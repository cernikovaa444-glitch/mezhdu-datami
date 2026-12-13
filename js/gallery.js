export function mountGallery(gallery, photos) {
  const image = gallery.querySelector('#room-image');
  const caption = gallery.querySelector('#gallery-label');
  const count = gallery.querySelector('#gallery-count');
  let current = 0;

  const thumbs = photos.map((photo, index) => {
    const button = document.createElement('button');
    const preview = document.createElement('img');
    button.className = 'gallery-thumb';
    button.type = 'button';
    button.setAttribute('aria-label', photo.caption);
    button.setAttribute('aria-controls', image.id);
    preview.src = photo.src;
    preview.alt = '';
    preview.width = 100;
    preview.height = 66;
    button.append(preview);
    button.addEventListener('click', () => show(index));
    return button;
  });

  function show(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    image.src = photo.src;
    image.alt = photo.alt;
    caption.textContent = photo.caption;
    count.textContent = current + 1 + ' из ' + photos.length;
    thumbs.forEach((button, i) => button.setAttribute('aria-pressed', i === current));
  }

  gallery
    .querySelector('.gallery-previous')
    .addEventListener('click', () => show(current - 1));
  gallery.querySelector('.gallery-next').addEventListener('click', () => show(current + 1));
  gallery.querySelector('#gallery-thumbs').append(...thumbs);
  gallery.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  show(0);
}
