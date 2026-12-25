import { describe, expect, test } from "vitest";
import { POST as contact } from "@/app/(backend)/api/v1/artists/[slug]/contact/route";
import { PATCH as answer } from "@/app/(backend)/api/v1/artists/me/inquiries/[id]/route";
import { GET as received } from "@/app/(backend)/api/v1/artists/me/inquiries/route";
import { GET as sent } from "@/app/(backend)/api/v1/inquiries/sent/route";
import { sendBookingInquiryEmail, sendBookingResponseEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { TestClient } from "../helpers/client";
import { createDj, createListener, type TestDj } from "../helpers/factories";

const REQUEST = {
  senderName: "Kofi",
  senderEmail: "kofi@example.test",
  eventType: "WEDDING",
  eventCity: "Lomé",
  message: "Bonjour, êtes-vous libre pour un mariage ?",
};

const book = (client: TestClient, dj: TestDj, body: object = REQUEST) =>
  client.call(contact, { params: { slug: dj.slug }, body });

describe("réservation", () => {
  test("de la demande à l'acceptation, chacun est prévenu", async () => {
    const [dj, organiser] = [await createDj(), await createListener()];

    const { status, data } = await book(organiser.client, dj);
    expect(status).toBe(200);
    expect(sendBookingInquiryEmail).toHaveBeenCalledWith(dj.email, expect.any(String), expect.objectContaining({ senderName: "Kofi" }));
    expect(JSON.stringify((await dj.client.call(received)).data)).toContain(data.id);

    const params = { id: data.id };
    const accepted = await dj.client.call(answer, { params, body: { status: "ACCEPTED", reply: "Avec plaisir" } });
    expect(accepted.data).toMatchObject({ status: "ACCEPTED", notified: true });
    expect(sendBookingResponseEmail).toHaveBeenCalledWith(REQUEST.senderEmail, expect.objectContaining({ accepted: true, reply: "Avec plaisir" }));
    expect((await organiser.client.call(sent)).data).toMatchObject([{ id: data.id, status: "ACCEPTED" }]);
    expect(await prisma.notification.count({ where: { userId: organiser.id } })).toBe(1);

    // La même réponse envoyée deux fois ne prévient pas deux fois
    await dj.client.call(answer, { params, body: { status: "ACCEPTED" } });
    expect(sendBookingResponseEmail).toHaveBeenCalledTimes(1);
  });

  test("un visiteur sans compte peut demander une réservation", async () => {
    const dj = await createDj();
    expect((await book(new TestClient(), dj)).status).toBe(200);
  });

  test("un autre DJ ne voit pas la demande et ne peut pas y répondre", async () => {
    const [dj, other] = [await createDj(), await createDj()];
    const { data } = await book(new TestClient(), dj);
    expect(JSON.stringify((await other.client.call(received)).data)).not.toContain(data.id);
    expect((await other.client.call(answer, { params: { id: data.id }, body: { status: "DECLINED" } })).status).toBe(404);
    expect((await prisma.bookingInquiry.findUnique({ where: { id: data.id } }))?.status).toBe("PENDING");
  });

  test("une demande incomplète est refusée", async () => {
    const result = await book(new TestClient(), await createDj(), { ...REQUEST, senderEmail: "pas-une-adresse", message: "court" });
    expect(result.status).toBe(400);
    expect(Object.keys(result.details)).toEqual(expect.arrayContaining(["senderEmail", "message"]));
  });
});
