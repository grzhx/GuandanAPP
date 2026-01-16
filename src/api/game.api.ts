import axios from "axios";

const rawBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE_URL = (rawBase || "").replace(/\/+$/, "");

if (!API_BASE_URL) {
  throw new Error("VITE_API_BASE_URL 未配置：请在 .env.development 中设置为 http://host:port");
}

export async function joinGameApi(token: string, username: string): Promise<number> {
  const res = await axios.post(
    `${API_BASE_URL}/join_game/${token}`,
    { username },
    { headers: { "Content-Type": "application/json" }, timeout: 15000 }
  );
  const seat = res.data?.player_number;
  if (seat === undefined || seat === null) {
    throw new Error(res.data?.msg || res.data?.message || "加入房间失败");
  }
  return seat;
}

export async function getPlayerGameState(token: string, playerId: number) {
  const res = await axios.get(`${API_BASE_URL}/get_player_game_state/${token}/${playerId}`, {
    headers: { "Content-Type": "application/json" },
    timeout: 15000,
  });
  return res.data;
}
