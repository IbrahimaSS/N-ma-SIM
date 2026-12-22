import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, currency = "GNF" } = body;

    // API Lengo Pay v3 : clé Bearer (lp_test_… en sandbox, lp_live_… en production).
    // L'ancienne clé de licence (Basic) et les routes v1/v2 ne sont plus acceptées.
    const apiKey = process.env.LENGO_API_KEY;
    const websiteId = process.env.LENGO_WEBSITE_ID;
    const apiBase = (process.env.LENGO_API_URL || "https://sandbox.lengopay.com/api/v3").replace(/\/+$/, "");

    if (!apiKey || !websiteId) {
      console.error("[LENGO PAY] LENGO_API_KEY ou LENGO_WEBSITE_ID manquant");
      return NextResponse.json({ error: "Paiement non configuré" }, { status: 500 });
    }

    // L'URL de retour pointera vers notre page spéciale d'iframe-callback
    // On utilise l'origine de la requête entrante
    const url = new URL(request.url);
    const returnUrl = `${url.origin}/borne/nouvelle-sim/paiement-callback`;

    const payload = {
      websiteid: websiteId,
      amount: amount,
      currency: currency,
      return_url: returnUrl,
    };

    const response = await fetch(`${apiBase}/checkout`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok || data.status !== "Success") {
      console.error("[LENGO PAY ERROR]", data);
      return NextResponse.json({ error: "Erreur lors de la génération du paiement Lengo Pay", details: data }, { status: 500 });
    }

    return NextResponse.json({
      pay_id: data.pay_id,
      payment_url: data.payment_url
    });

  } catch (error) {
    console.error("[API PAIEMENT ERROR]", error);
    return NextResponse.json({ error: "Erreur serveur interne" }, { status: 500 });
  }
}
