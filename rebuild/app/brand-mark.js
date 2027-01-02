export default function BrandMark() {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        backgroundColor: "currentColor",
        mask: 'url("/nav/logo-4974-73.svg?v=3") center / contain no-repeat',
        WebkitMask: 'url("/nav/logo-4974-73.svg?v=3") center / contain no-repeat',
      }}
    />
  );
}
