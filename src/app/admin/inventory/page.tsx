export const dynamic = 'force-dynamic';
import { getCachedInventoryData } from "@/lib/cache";
import InventoryClient from "./InventoryClient";

export default async function InventoryPage() {
  const { categories, buildings, rooms, devices, departments } = await getCachedInventoryData();

  return (
    <InventoryClient 
      initialCategories={categories}
      initialBuildings={buildings}
      initialRooms={rooms}
      initialDevices={devices}
      initialDepartments={departments}
    />
  );
}
