import { serviceMetadata, ServicePage, type PageProps } from "@/components/service/page";

export const generateMetadata = (props: PageProps) => serviceMetadata("de", props);

export default function Page(props: PageProps) {
  return <ServicePage locale="de" {...props} />;
}
