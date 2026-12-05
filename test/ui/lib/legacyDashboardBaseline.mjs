// The retired renderer is a parity baseline, not an application route.
// Tests activate its internal host explicitly; normal nav('dashboard') must always mount Vue.
export async function legacyDashboardBaseline(page, wait = 300) {
  await page.evaluate(() => {
    window.laVue?.route('__legacy-dashboard-parity');
    document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
    document.getElementById('view-dashboard').classList.add('active');
    document.querySelectorAll('.nav-item.active').forEach((el) => el.classList.remove('active'));
    document.querySelector('.nav-item[data-view="dashboard"]').classList.add('active');
    window.renderDash();
  });
  await page.waitForTimeout(wait);
}
