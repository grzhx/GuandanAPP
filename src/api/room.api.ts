// src/api/room.api.ts
import { http } from "@/api/http";

export interface CreateRoomResponse {
  roomId: string;
}

export async function createRoomApi(): Promise<CreateRoomResponse> {
  // TODO: 按后端真实路径调整
  const res = await http.post<CreateRoomResponse>("/room/create");
  return res.data;
}
