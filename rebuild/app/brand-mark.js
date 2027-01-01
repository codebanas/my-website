export default function BrandMark() {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        backgroundColor: "currentColor",
        mask: 'url("/nav/logo-4950-100.svg?v=2") center / contain no-repeat',
        WebkitMask: 'url("/nav/logo-4950-100.svg?v=2") center / contain no-repeat',
      }}
    />
  );
}
