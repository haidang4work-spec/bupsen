#!/usr/bin/env python3
"""Run the engine's mix_master with FFT convolution: same result, seconds instead of minutes."""
import runpy, sys
from pathlib import Path
import numpy as np
from scipy.signal import fftconvolve
np.convolve = lambda a, v, mode="full": fftconvolve(a, v, mode=mode)
script = Path(sys.argv[1]); sys.path.insert(0, str(script.parent)); sys.argv = sys.argv[1:]
runpy.run_path(str(script), run_name="__main__")
