#pragma OPENCL EXTENSION cl_khr_fp64 : enable
#pragma OPENCL FP_CONTRACT OFF

// Each work item owns one neuron and preserves the CPU summation order.
__kernel void first_layer(__global const double *weights,
                          __global const double *inputs,
                          __global double *sums, const uint shared_inputs) {
    const size_t neuron = get_global_id(0);
    const size_t row = get_global_id(1);
    weights += (row % MODEL_COUNT) * 249 * 32;
    const size_t input_row = shared_inputs ? row / MODEL_COUNT : row;
    double sum = weights[248 * 32 + neuron];
    for (int channel = 0; channel < 248; ++channel) {
        sum = sum + inputs[input_row * 248 + channel] * weights[channel * 32 + neuron];
    }
    sums[row * 32 + neuron] = sum;
}
