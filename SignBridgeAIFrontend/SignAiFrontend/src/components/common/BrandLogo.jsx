export function BrandLogo({ size = 'md' }) {
  const height = size === 'lg' ? 68 : size === 'sm' ? 36 : 48;

  return (
    <span className="d-inline-flex align-items-center">
      <img
        src="/SignBridgeLogo.png"
        alt="SignBridge AI"
        height={height}
        style={{
          height: `${height}px`,
          width: 'auto',
          maxWidth: '100%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </span>
  );
}
