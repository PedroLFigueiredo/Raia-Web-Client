import BaseCarousel, { CarouselItem } from './BaseCarousel';

export default function PartnerCarousel({ logos }: { logos: CarouselItem[] }) {
  return (
    <BaseCarousel items={logos} speed={20} squareSize={160} padding="0 40px" />
  );
}
