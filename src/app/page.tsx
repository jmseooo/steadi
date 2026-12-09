import Gnb from "@/components/Gnb";
import HomeScreen from "@/components/home/HomeScreen";
import { getHomeData, getReconnectAlerts } from "@/lib/data";

export default async function Home() {
  const [data, reconnect] = await Promise.all([getHomeData(), getReconnectAlerts("/")]);
  return (
    <>
      <Gnb active="Home" />
      <HomeScreen data={data} reconnect={reconnect} />
    </>
  );
}
