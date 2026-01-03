import BaseCarousel, { CarouselItem } from './BaseCarousel';

export default function InstitutionsCarousel({
  institutions,
}: {
  institutions: CarouselItem[];
}) {
  return (
    <BaseCarousel
      items={institutions}
      speed={25}
      squareSize={180}
      padding="0 8px"
    />
  );
}
