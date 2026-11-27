// Stores one view's result at one width: each side's status and whether its screenshot was saved, and the styles read at the style width.
export function recordResult(results, view, width, mockRes, appRes) {
  const entry = results.get(view.id);
  entry.widths[width] = {
    mock: mockRes.status,
    app: appRes.status,
    mockShot: mockRes.shot === true,
    appShot: appRes.shot === true,
  };
  if (mockRes.styles) entry.mockStyles = mockRes.styles;
  if (appRes.styles) entry.appStyles = appRes.styles;
}
