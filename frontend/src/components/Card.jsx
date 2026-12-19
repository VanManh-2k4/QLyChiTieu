import { Card as DesignCard } from './ui/Card.jsx';

export function Card({ children, className = '', ...props }) {
  return (
    <DesignCard variant="glass" padding="md" className={className} {...props}>
      {children}
    </DesignCard>
  );
}
