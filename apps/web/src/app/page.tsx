import { HomeHub } from "@/features/hub/home-hub";
import { getRequestLocale } from "@/lib/request-locale";
export default async function Home() {
  return <HomeHub locale={await getRequestLocale()} />;
}
