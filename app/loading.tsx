import Loader from "@/components/Loader";

/** Route-transition loading shell: the store's custom loader. */
export default function Loading() {
  return (
    <div className="wrap py-20">
      <Loader label="Loading" />
    </div>
  );
}
