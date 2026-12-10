import { LayerConfig, WeightBrushState } from '../types';

export interface OverlayCallbacks {
  getSelectedLayer: () => LayerConfig | null;
  getLayerDisplayName?: (layer: LayerConfig) => string;
  onPinChanged: (layer: LayerConfig) => void;
  onPaintAt: (layer: LayerConfig, normX: number, normY: number, mode: 'paint' | 'erase') => void;
  onMouseParallax: (nx: number, ny: number) => void;
}

export class StudioOverlay {
  private ctx: CanvasRenderingContext2D;
  private dragTarget: 'p0' | 'p1' | 'paint' | null = null;
  private paintMode: 'paint' | 'erase' = 'paint';
  private pointer = { x: -1, y: -1, inside: false };

  public showGizmo = false;
  public brush: WeightBrushState = {
    active: false,
    mode: 'paint',
    radius: 0.065,
    strength: 0.65,
  };

  constructor(private canvas: HTMLCanvasElement, private cb: OverlayCallbacks) {
    this.ctx = canvas.getContext('2d')!;
    this.bindEvents();
  }

  private toNorm(ev: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height)),
    };
  }

  private bindEvents(): void {
    this.canvas.addEventListener('contextmenu', (e) => {
      if (this.brush.active) e.preventDefault();
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const layer = this.cb.getSelectedLayer();
      const pt = this.toNorm(e);
      this.pointer = { ...pt, inside: true };

      if (this.brush.active && layer) {
        this.dragTarget = 'paint';
        this.paintMode = e.button === 2 ? 'erase' : this.brush.mode;
        this.canvas.setPointerCapture(e.pointerId);
        this.cb.onPaintAt(layer, pt.x, pt.y, this.paintMode);
        return;
      }

      if (this.showGizmo && layer && layer.role !== 'background') {
        const aspect = this.canvas.width / Math.max(1, this.canvas.height);
        const d0 = Math.hypot((pt.x - layer.pin.x0) * aspect, pt.y - layer.pin.y0);
        const d1 = Math.hypot((pt.x - layer.pin.x1) * aspect, pt.y - layer.pin.y1);
        if (d0 < 0.035) {
          this.dragTarget = 'p0';
          this.canvas.setPointerCapture(e.pointerId);
          return;
        }
        if (d1 < 0.035) {
          this.dragTarget = 'p1';
          this.canvas.setPointerCapture(e.pointerId);
          return;
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this.toNorm(e);
      this.pointer = { ...pt, inside: true };

      // Update mouse 2.5D parallax (-1..1)
      this.cb.onMouseParallax((pt.x - 0.5) * 2, (pt.y - 0.5) * 2);

      const layer = this.cb.getSelectedLayer();
      if (!layer || !this.dragTarget) return;

      if (this.dragTarget === 'paint') {
        this.cb.onPaintAt(layer, pt.x, pt.y, this.paintMode);
      } else if (this.dragTarget === 'p0') {
        layer.pin.x0 = Math.round(pt.x * 1000) / 1000;
        layer.pin.y0 = Math.round(pt.y * 1000) / 1000;
        this.cb.onPinChanged(layer);
      } else if (this.dragTarget === 'p1') {
        layer.pin.x1 = Math.round(pt.x * 1000) / 1000;
        layer.pin.y1 = Math.round(pt.y * 1000) / 1000;
        this.cb.onPinChanged(layer);
      }
    });

    const endDrag = () => {
      this.dragTarget = null;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
    this.canvas.addEventListener('pointerleave', () => {
      this.pointer.inside = false;
      this.dragTarget = null;
      this.cb.onMouseParallax(0, 0);
    });
  }

  public syncSize(w: number, h: number): void {
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  public draw(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const layer = this.cb.getSelectedLayer();
    if (!layer) return;

    if (this.showGizmo && layer.role !== 'background') {
      const x0 = layer.pin.x0 * w;
      const y0 = layer.pin.y0 * h;
      const x1 = layer.pin.x1 * w;
      const y1 = layer.pin.y1 * h;

      // Bounding box hint
      if (layer.bbox) {
        const [bx0, by0, bx1, by1] = layer.bbox;
        ctx.save();
        ctx.strokeStyle = 'rgba(99, 164, 255, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(bx0 * w, by0 * h, (bx1 - bx0) * w, (by1 - by0) * h);
        ctx.restore();
      }

      // Fixed & Influence radius rings around Pin root
      const rFixed = layer.sway.fixedRadius * h;
      const rInf = (layer.sway.fixedRadius + layer.sway.influenceRadius) * h;

      ctx.save();
      ctx.beginPath();
      ctx.arc(x0, y0, rFixed, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x0, y0, rInf, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(44, 230, 138, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.restore();

      // Pin Bone Line
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = '#ffbe4f';
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 4;
      ctx.stroke();

      // Root handle P0
      ctx.beginPath();
      ctx.arc(x0, y0, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9f1c';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Tip handle P1
      ctx.beginPath();
      ctx.arc(x1, y1, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#2ce68a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Label
      const displayName = this.cb.getLayerDisplayName ? this.cb.getLayerDisplayName(layer) : layer.label;
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.fillStyle = '#ffdf99';
      ctx.fillText(`PIN · ${displayName}`, x0 + 13, y0 - 10);
      ctx.restore();
    }

    // Weight brush cursor ring
    if (this.brush.active && this.pointer.inside) {
      const cx = this.pointer.x * w;
      const cy = this.pointer.y * h;
      const r = this.brush.radius * h;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      const isErase = this.brush.mode === 'erase';
      ctx.strokeStyle = isErase ? '#ff6b81' : '#2ce68a';
      ctx.fillStyle = isErase ? 'rgba(255, 107, 129, 0.14)' : 'rgba(44, 230, 138, 0.14)';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}
