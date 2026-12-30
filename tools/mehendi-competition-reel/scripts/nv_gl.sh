#!/bin/bash
# nv_gl.sh - NVIDIA OpenGL/EGL/Vulkan userspace inside a GPU container (Vast.ai / Kaggle), so Chrome WebGL runs on the GPU.
# Many GPU containers only get the CUDA libs; then Chrome silently falls back to SwiftShader (CPU).
# Fix (same as channels/BrokeDown/tools/kaggle-gpu-render.md): take the GL/EGL/Vulkan libs of the SAME driver version
# from NVIDIA's .run installer (extract only, no install), plus the glvnd EGL vendor + Vulkan ICD json files.
export DEBIAN_FRONTEND=noninteractive
lib=/usr/lib/x86_64-linux-gnu
apt-get install -y -qq libegl1 libgl1 libgles2 libvulkan1 libglvnd0 >/dev/null 2>&1
ver=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader 2>/dev/null | head -1 | tr -d ' ')
[ -z "$ver" ] && { echo "nv_gl: no nvidia-smi / GPU"; exit 2; }
have() { ls $lib/$1 >/dev/null 2>&1; }
src=mounted
if ! have "libEGL_nvidia.so.*" || ! have "libnvidia-eglcore.so.*" || ! have "libnvidia-glcore.so.*"; then
  src=extracted; run=/root/NVIDIA-$ver.run
  curl -sfL -o $run https://us.download.nvidia.com/XFree86/Linux-x86_64/$ver/NVIDIA-Linux-x86_64-$ver.run || \
  curl -sfL -o $run https://us.download.nvidia.com/tesla/$ver/NVIDIA-Linux-x86_64-$ver.run || { echo "nv_gl: driver $ver .run download failed"; exit 3; }
  (cd /root && sh $run --extract-only --target /root/nv >/dev/null 2>&1)
  cd /root/nv && for f in libEGL_nvidia.so.$ver libGLX_nvidia.so.$ver libGLESv2_nvidia.so.$ver libGLESv1_CM_nvidia.so.$ver \
    libnvidia-glcore.so.$ver libnvidia-eglcore.so.$ver libnvidia-glsi.so.$ver libnvidia-glvkspirv.so.$ver libnvidia-tls.so.$ver \
    libnvidia-rtcore.so.$ver libnvidia-gpucomp.so.$ver libnvidia-allocator.so.$ver libnvidia-egl-gbm.so.* libnvidia-egl-wayland.so.*; do
    [ -e $lib/$f ] || cp -n $f $lib/ 2>/dev/null; done
  cd $lib && for p in "libEGL_nvidia.so.0 libEGL_nvidia.so.$ver" "libGLX_nvidia.so.0 libGLX_nvidia.so.$ver" \
    "libGLESv2_nvidia.so.2 libGLESv2_nvidia.so.$ver" "libnvidia-allocator.so.1 libnvidia-allocator.so.$ver"; do
    set -- $p; [ -e $1 ] || ln -sf $2 $1; done
  rm -f $run
fi
mkdir -p /usr/share/glvnd/egl_vendor.d /usr/share/vulkan/icd.d
ls /usr/share/glvnd/egl_vendor.d/*nvidia*.json >/dev/null 2>&1 || \
  echo '{"file_format_version":"1.0.0","ICD":{"library_path":"libEGL_nvidia.so.0"}}' > /usr/share/glvnd/egl_vendor.d/10_nvidia.json
ls /usr/share/vulkan/icd.d/*nvidia*.json /etc/vulkan/icd.d/*nvidia*.json >/dev/null 2>&1 || \
  echo '{"file_format_version":"1.0.1","ICD":{"library_path":"libGLX_nvidia.so.0","api_version":"1.3"}}' > /usr/share/vulkan/icd.d/nvidia_icd.json
ldconfig
echo "nv_gl: driver $ver, libs $src, EGL $(ls $lib/libEGL_nvidia.so.* 2>/dev/null | wc -l) file(s)"
