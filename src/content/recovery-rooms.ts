import recoveryRoomsData from "./en/recovery-rooms.json";
import { recoveryRoomsSchema } from "./schemas/recovery-rooms";

export const recoveryRooms = recoveryRoomsSchema.parse(recoveryRoomsData);
