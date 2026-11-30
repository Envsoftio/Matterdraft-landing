export function toggleCasePacketTheme() {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem('casepacket-theme', theme)
  } catch {
    /* The theme still applies for this visit. */
  }
  return theme
}
