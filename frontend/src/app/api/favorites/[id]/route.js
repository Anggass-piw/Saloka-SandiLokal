import { NextResponse } from "next/server";
import { deleteFavorite, favoriteErrorResponse, requireDeviceId } from "@/lib/favorites";

export async function DELETE(request, { params }) {
  try {
    const deviceId = requireDeviceId(request);
    const deleted = await deleteFavorite(deviceId, params?.id);
    if (!deleted) {
      return NextResponse.json({ detail: "Item favorit tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id: params.id });
  } catch (error) {
    return favoriteErrorResponse(error, NextResponse);
  }
}
