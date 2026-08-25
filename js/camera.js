// camera.js — Webcam access and video management

export class Camera {
    constructor() {
        this.video = null;
        this.stream = null;
        this.ready = false;
    }

    async init() {
        this.video = document.getElementById('webcam');

        const constraints = {
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'user',
                frameRate: { ideal: 30 },
            },
            audio: false,
        };

        try {
            this.stream = await navigator.mediaDevices.getUserMedia(constraints);
            this.video.srcObject = this.stream;

            return new Promise((resolve, reject) => {
                this.video.onloadedmetadata = () => {
                    this.video.play().then(() => {
                        this.ready = true;
                        resolve(true);
                    }).catch(reject);
                };
                this.video.onerror = () => reject(new Error('Video element error'));
            });
        } catch (err) {
            console.error('Camera init failed:', err.name, err.message);
            throw err;
        }
    }

    getVideo() {
        return this.video;
    }

    isReady() {
        return this.ready && this.video && this.video.readyState >= 2;
    }

    getVideoWidth() {
        return this.video ? this.video.videoWidth : 0;
    }

    getVideoHeight() {
        return this.video ? this.video.videoHeight : 0;
    }

    drawMirrored(ctx, canvasW, canvasH, overlayAlpha) {
        if (!this.isReady()) return;

        ctx.save();
        ctx.translate(canvasW, 0);
        ctx.scale(-1, 1);

        const vw = this.video.videoWidth;
        const vh = this.video.videoHeight;
        const videoAspect = vw / vh;
        const canvasAspect = canvasW / canvasH;

        let drawW, drawH, offsetX, offsetY;

        if (canvasAspect > videoAspect) {
            drawW = canvasW;
            drawH = canvasW / videoAspect;
            offsetX = 0;
            offsetY = (canvasH - drawH) / 2;
        } else {
            drawH = canvasH;
            drawW = canvasH * videoAspect;
            offsetX = (canvasW - drawW) / 2;
            offsetY = 0;
        }

        ctx.drawImage(this.video, offsetX, offsetY, drawW, drawH);
        ctx.restore();

        if (overlayAlpha > 0) {
            ctx.fillStyle = `rgba(10, 14, 39, ${overlayAlpha})`;
            ctx.fillRect(0, 0, canvasW, canvasH);
        }
    }

    stop() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        if (this.video) {
            this.video.srcObject = null;
        }
        this.ready = false;
    }

    static isSupported() {
        return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    }
}
