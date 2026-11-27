export function carouselImageUrl(slide) {
  if (slide.imageFileName) {
    return `/api/staff/carousel/images/${encodeURIComponent(slide.imageFileName)}`;
  }
  return slide.imageUrl;
}
