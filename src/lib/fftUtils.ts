export class FFTUtils {
  static transform(real: number[], imag: number[]): void {
    const n = real.length;
    if (n !== imag.length) {
      throw new Error('Real and imaginary arrays must have the same length');
    }
    
    if (n & (n - 1)) {
      throw new Error('Array length must be a power of 2');
    }
    
    FFTUtils.bitReverse(real, imag);
    
    for (let m = 2; m <= n; m <<= 1) {
      const theta = -2 * Math.PI / m;
      const wr = Math.cos(theta);
      const wi = Math.sin(theta);
      
      for (let i = 0; i < n; i += m) {
        let wReal = 1;
        let wImag = 0;
        
        for (let j = 0; j < m / 2; j++) {
          const idx1 = i + j;
          const idx2 = i + j + m / 2;
          
          const tReal = wReal * real[idx2] - wImag * imag[idx2];
          const tImag = wReal * imag[idx2] + wImag * real[idx2];
          
          real[idx2] = real[idx1] - tReal;
          imag[idx2] = imag[idx1] - tImag;
          
          real[idx1] = real[idx1] + tReal;
          imag[idx1] = imag[idx1] + tImag;
          
          const nextWReal = wReal * wr - wImag * wi;
          const nextWImag = wReal * wi + wImag * wr;
          wReal = nextWReal;
          wImag = nextWImag;
        }
      }
    }
  }
  
  static bitReverse(real: number[], imag: number[]): void {
    const n = real.length;
    let j = 0;
    
    for (let i = 1; i < n - 1; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) {
        j ^= bit;
      }
      j ^= bit;
      
      if (i < j) {
        const tempReal = real[i];
        const tempImag = imag[i];
        real[i] = real[j];
        imag[i] = imag[j];
        real[j] = tempReal;
        imag[j] = tempImag;
      }
    }
  }
  
  static inverseTransform(real: number[], imag: number[]): void {
    const n = real.length;
    
    for (let i = 0; i < n; i++) {
      imag[i] = -imag[i];
    }
    
    FFTUtils.transform(real, imag);
    
    for (let i = 0; i < n; i++) {
      real[i] /= n;
      imag[i] /= -n;
    }
  }
  
  static nextPowerOf2(n: number): number {
    return Math.pow(2, Math.ceil(Math.log2(n)));
  }
  
  static padToPowerOf2(data: number[], padValue: number = 0): number[] {
    const nextPower = FFTUtils.nextPowerOf2(data.length);
    const padded = new Array(nextPower).fill(padValue);
    data.forEach((val, idx) => {
      padded[idx] = val;
    });
    return padded;
  }
  
  static applyWindow(data: number[], windowType: 'hanning' | 'hamming' | 'blackman' = 'hanning'): number[] {
    const n = data.length;
    const windowed = new Array(n);
    
    for (let i = 0; i < n; i++) {
      let window: number;
      
      switch (windowType) {
        case 'hanning':
          window = 0.5 * (1 - Math.cos(2 * Math.PI * i / (n - 1)));
          break;
        case 'hamming':
          window = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (n - 1));
          break;
        case 'blackman':
          window = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)) + 0.08 * Math.cos(4 * Math.PI * i / (n - 1));
          break;
        default:
          window = 1;
      }
      
      windowed[i] = data[i] * window;
    }
    
    return windowed;
  }
}
