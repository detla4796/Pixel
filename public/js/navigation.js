export function showScreen(screenId, windowTitle) {
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.hidden = screen.id !== screenId;
  });
  document.title = windowTitle;
}
