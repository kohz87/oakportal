// Redraws the whole signature pad from its strokes: a 600 × 180 picture with round, 2.5 px lines. A stroke of one point draws nothing.
export function drawStrokes(context: CanvasRenderingContext2D, strokes: { x: number; y: number }[][], ink: string): void {
  context.clearRect(0, 0, 600, 180);
  context.lineWidth = 2.5;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = ink;
  for (const stroke of strokes) {
    const [first, ...rest] = stroke;
    if (!first || rest.length === 0) continue;
    context.beginPath();
    context.moveTo(first.x, first.y);
    for (const point of rest) context.lineTo(point.x, point.y);
    context.stroke();
  }
}
