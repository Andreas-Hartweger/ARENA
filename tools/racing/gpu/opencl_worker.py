"""Serve Float64 first-layer predictions on an explicitly selected Windows OpenCL GPU."""
import ctypes as ct
import os
from pathlib import Path
import struct
import sys
from time import perf_counter_ns

POINTER = ct.c_void_p
SIZE = ct.c_size_t
UINT = ct.c_uint
ULONG = ct.c_uint64
INT = ct.c_int
MAX_ROWS = 4096
INPUTS = 248
OUTPUTS = 32
LAYER_BYTES = (INPUTS + 1) * OUTPUTS * 8
OPENCL = ct.WinDLL("OpenCL.dll")


def bind(name, result, *arguments):
    function = getattr(OPENCL, name)
    function.restype = result
    function.argtypes = arguments
    return function


platform_ids = bind("clGetPlatformIDs", INT, UINT, POINTER, POINTER)
device_ids = bind("clGetDeviceIDs", INT, POINTER, ULONG, UINT, POINTER, POINTER)
device_info = bind("clGetDeviceInfo", INT, POINTER, UINT, SIZE, POINTER, POINTER)
create_context = bind("clCreateContext", POINTER, POINTER, UINT, POINTER, POINTER, POINTER, POINTER)
create_queue = bind("clCreateCommandQueue", POINTER, POINTER, POINTER, ULONG, POINTER)
create_program = bind("clCreateProgramWithSource", POINTER, POINTER, UINT, POINTER, POINTER, POINTER)
build_program = bind("clBuildProgram", INT, POINTER, UINT, POINTER, ct.c_char_p, POINTER, POINTER)
program_info = bind("clGetProgramBuildInfo", INT, POINTER, POINTER, UINT, SIZE, POINTER, POINTER)
create_kernel = bind("clCreateKernel", POINTER, POINTER, ct.c_char_p, POINTER)
create_buffer = bind("clCreateBuffer", POINTER, POINTER, ULONG, SIZE, POINTER, POINTER)
set_argument = bind("clSetKernelArg", INT, POINTER, UINT, SIZE, POINTER)
write_buffer = bind("clEnqueueWriteBuffer", INT, POINTER, POINTER, UINT, SIZE, SIZE, POINTER, UINT, POINTER, POINTER)
read_buffer = bind("clEnqueueReadBuffer", INT, POINTER, POINTER, UINT, SIZE, SIZE, POINTER, UINT, POINTER, POINTER)
enqueue_kernel = bind("clEnqueueNDRangeKernel", INT, POINTER, POINTER, UINT, POINTER, POINTER, POINTER, UINT, POINTER, POINTER)
profile_event = bind("clGetEventProfilingInfo", INT, POINTER, UINT, SIZE, POINTER, POINTER)
release_event = bind("clReleaseEvent", INT, POINTER)


def check(code):
    if code:
        raise RuntimeError(f"OpenCL returned {code}")


def create(function, *args):
    error = INT()
    handle = function(*args, ct.byref(error))
    check(error.value)
    return POINTER(handle)


def enumerate_ids(function, *args):
    count = UINT()
    status = function(*args, 0, None, ct.byref(count))
    if status == -1:  # CL_DEVICE_NOT_FOUND
        return []
    check(status)
    result = (POINTER * count.value)()
    check(function(*args, count, result, None))
    return [POINTER(value) for value in result]


def property_bytes(device, parameter):
    length = SIZE()
    check(device_info(device, parameter, 0, None, ct.byref(length)))
    result = ct.create_string_buffer(length.value)
    check(device_info(device, parameter, length, result, None))
    return result.raw


def select_gpu():
    substring = os.environ.get("ARENA_OPENCL_DEVICE", "Arc(TM) 140T").casefold()
    for platform in enumerate_ids(platform_ids):
        for device in enumerate_ids(device_ids, platform, 4):  # CL_DEVICE_TYPE_GPU
            name = property_bytes(device, 0x102B).rstrip(b"\0").decode()
            extensions = property_bytes(device, 0x1030).rstrip(b"\0").split()
            if substring in name.casefold() and b"cl_khr_fp64" in extensions:
                return device, name
    raise RuntimeError(f"No OpenCL FP64 GPU matches {substring!r}")


def event_time(event, parameter):
    timestamp = ULONG()
    check(profile_event(event, parameter, ct.sizeof(timestamp), ct.byref(timestamp), None))
    return timestamp.value


def serve(weight_path):
    weights = weight_path.read_bytes()
    bank_count, remainder = divmod(len(weights), LAYER_BYTES)
    if remainder or not 1 <= bank_count <= 64:
        raise ValueError("Expected one to 64 transposed first-layer weight banks")
    device, name = select_gpu()
    context = create(create_context, None, 1, ct.byref(device), None, None)
    queue = create(create_queue, context, device, 2)  # CL_QUEUE_PROFILING_ENABLE
    source = ct.c_char_p(Path(__file__).with_name("first-layer.cl").read_bytes())
    program = create(create_program, context, 1, ct.byref(source), None)
    options = f"-cl-std=CL1.2 -DMODEL_COUNT={bank_count}".encode("ascii")
    if build_program(program, 1, ct.byref(device), options, None, None):
        log = ct.create_string_buffer(65536)
        program_info(program, device, 0x1183, len(log), log, None)
        raise RuntimeError(log.value.decode(errors="replace"))
    kernel = create(create_kernel, program, b"first_layer")
    # CL_MEM_READ_ONLY|CL_MEM_COPY_HOST_PTR, READ_ONLY, WRITE_ONLY respectively.
    weight_buffer = create(create_buffer, context, 4 | 32, len(weights), ct.c_char_p(weights))
    inputs = create(create_buffer, context, 4, MAX_ROWS * INPUTS * 8, None)
    sums = create(create_buffer, context, 2, MAX_ROWS * OUTPUTS * 8, None)
    for index, buffer in enumerate((weight_buffer, inputs, sums)):
        check(set_argument(kernel, index, ct.sizeof(POINTER), ct.byref(buffer)))

    print(f"OpenCL GPU: {name}", file=sys.stderr, flush=True)
    requests = sys.stdin.buffer
    responses = sys.stdout.buffer
    responses.write(b"R")
    responses.flush()
    while header := requests.read(8):
        if len(header) != 8:
            raise EOFError("Truncated batch header")
        input_rows, shared = struct.unpack("<II", header)
        rows = input_rows * bank_count if shared else input_rows
        if shared not in (0, 1) or not 1 <= rows <= MAX_ROWS:
            raise ValueError("Invalid GPU dispatch dimensions")
        if not shared and bank_count > 1 and rows != bank_count:
            raise ValueError("Expected one observation per model")
        shared_flag = UINT(shared)
        check(set_argument(kernel, 3, ct.sizeof(shared_flag), ct.byref(shared_flag)))
        byte_count = input_rows * INPUTS * 8
        values = requests.read(byte_count)
        if len(values) != byte_count:
            raise EOFError("Truncated observation bank")
        result = ct.create_string_buffer(rows * OUTPUTS * 8)
        dimensions = (SIZE * 2)(OUTPUTS, rows)
        event = POINTER()
        start = perf_counter_ns()
        check(write_buffer(queue, inputs, 1, 0, len(values), ct.c_char_p(values), 0, None, None))
        check(enqueue_kernel(queue, kernel, 2, None, dimensions, None, 0, None, ct.byref(event)))
        try:
            check(read_buffer(queue, sums, 1, 0, len(result), result, 0, None, None))
            host_ns = perf_counter_ns() - start
            kernel_ns = event_time(event, 0x1283) - event_time(event, 0x1282)
        finally:
            check(release_event(event))
        responses.write(struct.pack("<QQ", host_ns, kernel_ns) + result.raw)
        responses.flush()


if __name__ == "__main__":
    serve(Path(sys.argv[1]))
