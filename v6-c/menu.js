// The menu, and the list of sections beside a long document. Every page uses this.
{
  const menu = document.getElementById('menu');
  document.getElementById('open-menu').addEventListener('click', () => menu.showModal());
  document.getElementById('close-menu').addEventListener('click', () => menu.close());
  menu.addEventListener('click', event => { if (event.target.closest('a')) menu.close(); });
  const contents = document.querySelector('.contents');
  if (contents && matchMedia('(min-width: 64rem)').matches) contents.open = true;
}
