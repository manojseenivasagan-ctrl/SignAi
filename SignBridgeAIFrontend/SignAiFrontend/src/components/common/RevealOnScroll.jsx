import { useScrollReveal } from '../../hooks/useScrollReveal';

export function RevealOnScroll({ children, className = '', delayMs = 0 }) {
  const { ref, isVisible } = useScrollReveal();

  return (
    <div
      ref={ref}
      className={`sb-reveal ${isVisible ? 'sb-reveal-visible' : ''} ${className}`}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
