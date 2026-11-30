// Presentation geometry only. Focused middle stages share one result-specific frame.
// Size changes for the viewport/column or an intentional full-photo/focus transition.
export function stageLayout({ width, height, availableWidth, viewportHeight, desktop, navigationHeight = 100, stageTop = 0, allowUpscale = false, mobileInsets }) {
  const ratio = width / height, tall = ratio < .4;
  const cap = desktop ? Math.min(480, viewportHeight * .52) : Math.min(tall ? 440 : 360, viewportHeight * (tall ? .48 : .38), (allowUpscale ? Infinity : Math.max(160, viewportHeight - stageTop - 68 - 54 - 12)));
  const fittedCap = !desktop && mobileInsets
    ? Math.min(
        viewportHeight * (tall ? .48 : .42),
        Math.max(Math.min(108, viewportHeight * .32), viewportHeight - mobileInsets.chrome - mobileInsets.toolbar - 18),
      )
    : cap;
  const imageWidth = Math.max(1, Math.min(allowUpscale ? Infinity : width, availableWidth - 2, fittedCap * ratio));
  const imageHeight = imageWidth / ratio;
  return { width: imageWidth, height: imageHeight, ratio };
}
