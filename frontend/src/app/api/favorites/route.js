import { NextResponse } from "next/server";
import {
  clearFavorites,
  createFavorite,
  favoriteErrorResponse,
  listFavorites,
  requireDeviceId,
} from "@/lib/favorites";

export async function GET(request) {
  try {
    const deviceId = requireDeviceId(request);
    const itemType = new URL(request.url).searchParams.get("item_type");
    const favorites = await listFavorites(deviceId, itemType);
    return NextResponse.json(favorites);
  } catch (error) {
    return favoriteErrorResponse(error, NextResponse);
  }
}

export async function POST(request) {
  try {
    const deviceId = requireDeviceId(request);
    let payload;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json({ detail: "Format data favorit tidak valid." }, { status: 422 });
    }
    const favorite = await createFavorite(deviceId, payload);
    return NextResponse.json(favorite, { status: 201 });
  } catch (error) {
    return favoriteErrorResponse(error, NextResponse);
  }
}

export async function DELETE(request) {
  try {
    const deviceId = requireDeviceId(request);
    const deleted = await clearFavorites(deviceId);
    return NextResponse.json({
      deleted,
      message: "Semua favorit perangkat ini berhasil dihapus.",
    });
  } catch (error) {
    return favoriteErrorResponse(error, NextResponse);
  }
}
