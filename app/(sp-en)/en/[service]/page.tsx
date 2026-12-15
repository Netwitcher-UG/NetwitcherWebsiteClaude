import { serviceMetadata, ServicePage, type PageProps } from "@/components/service/page";

export const generateMetadata = (props: PageProps) => serviceMetadata("en", props);

export default function Page(props: PageProps) {
  return <ServicePage locale="en" {...props} />;
}
