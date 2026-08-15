import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(
  body: unknown,
  status = 200
) {
  return new Response(
    JSON.stringify(body),
    {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type":
          "application/json",
      },
    }
  );
}

function escapeHtml(
  value: unknown
) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(
      "ok",
      {
        headers: corsHeaders,
      }
    );
  }

  if (req.method !== "POST") {
    return jsonResponse(
      {
        error:
          "Method not allowed.",
      },
      405
    );
  }

  try {
    const RESEND_API_KEY =
      Deno.env.get(
        "RESEND_API_KEY"
      );

    /*
     * Optional test recipient.
     * While using Resend's onboarding@resend.dev sender,
     * set RESEND_TEST_EMAIL to the email address that owns
     * the Resend account. After a custom domain is verified,
     * remove RESEND_TEST_EMAIL and the real owner email is
     * used automatically.
     */
    const TEST_RECIPIENT_EMAIL =
      Deno.env.get(
        "RESEND_TEST_EMAIL"
      )?.trim() || "";

    const SUPABASE_URL =
      Deno.env.get(
        "SUPABASE_URL"
      );

    const SERVICE_ROLE_KEY =
      Deno.env.get(
        "SUPABASE_SERVICE_ROLE_KEY"
      );

    if (!RESEND_API_KEY) {
      throw new Error(
        "RESEND_API_KEY is missing."
      );
    }

    if (
      !SUPABASE_URL ||
      !SERVICE_ROLE_KEY
    ) {
      throw new Error(
        "Supabase server secrets are missing."
      );
    }

    /*
     * -----------------------------------------
     * Verify logged-in user
     * -----------------------------------------
     */
    const authHeader =
      req.headers.get(
        "Authorization"
      );

    if (
      !authHeader ||
      !authHeader.startsWith(
        "Bearer "
      )
    ) {
      return jsonResponse(
        {
          error:
            "Unauthorized.",
        },
        401
      );
    }

    const accessToken =
      authHeader.replace(
        "Bearer ",
        ""
      );

    const supabaseAdmin =
      createClient(
        SUPABASE_URL,
        SERVICE_ROLE_KEY,
        {
          auth: {
            persistSession:
              false,
            autoRefreshToken:
              false,
          },
        }
      );

    const {
      data: userData,
      error: userError,
    } =
      await supabaseAdmin
        .auth
        .getUser(
          accessToken
        );

    if (
      userError ||
      !userData?.user
    ) {
      return jsonResponse(
        {
          error:
            "Invalid authentication.",
        },
        401
      );
    }

    const currentUser =
      userData.user;

    /*
     * -----------------------------------------
     * Only active Admin can send emails
     * -----------------------------------------
     */
    const {
      data: adminProfile,
      error: adminError,
    } =
      await supabaseAdmin
        .from("profiles")
        .select(
          "id, role, is_active"
        )
        .eq(
          "id",
          currentUser.id
        )
        .single();

    if (
      adminError ||
      !adminProfile ||
      adminProfile.role !==
        "admin" ||
      adminProfile.is_active ===
        false
    ) {
      return jsonResponse(
        {
          error:
            "Admin access required.",
        },
        403
      );
    }

    /*
     * -----------------------------------------
     * Read request
     *
     * mode:
     * status = automatic status email
     * custom = manual admin notification
     * -----------------------------------------
     */
    const body =
      await req.json();

    const hotelId =
      body?.hotelId;

    const mode =
      body?.mode ||
      "status";

    if (!hotelId) {
      return jsonResponse(
        {
          error:
            "hotelId is required.",
        },
        400
      );
    }

    /*
     * -----------------------------------------
     * Load hotel
     * -----------------------------------------
     */
    const {
      data: hotel,
      error: hotelError,
    } =
      await supabaseAdmin
        .from("hotels")
        .select(`
          id,
          owner_id,
          hotel_name,
          business_name,
          email,
          status,
          rejection_reason,
          requested_changes
        `)
        .eq(
          "id",
          hotelId
        )
        .single();

    if (
      hotelError ||
      !hotel
    ) {
      return jsonResponse(
        {
          error:
            "Hotel not found.",
        },
        404
      );
    }

    /*
     * -----------------------------------------
     * Owner email
     * -----------------------------------------
     */
    let ownerEmail =
      hotel.email;

    if (hotel.owner_id) {
      const {
        data: ownerProfile,
      } =
        await supabaseAdmin
          .from("profiles")
          .select(
            "email, full_name"
          )
          .eq(
            "id",
            hotel.owner_id
          )
          .maybeSingle();

      if (
        ownerProfile?.email
      ) {
        ownerEmail =
          ownerProfile.email;
      }
    }

    if (!ownerEmail) {
      return jsonResponse(
        {
          error:
            "Hotel owner email is missing.",
        },
        400
      );
    }

    const recipientEmail =
      TEST_RECIPIENT_EMAIL ||
      ownerEmail;

    /*
     * -----------------------------------------
     * Build email
     * -----------------------------------------
     */
    let subject = "";
    let title = "";
    let message = "";

    if (mode === "custom") {
      subject =
        String(
          body?.subject || ""
        ).trim();

      message =
        String(
          body?.message || ""
        ).trim();

      title =
        subject;

      if (
        !subject ||
        !message
      ) {
        return jsonResponse(
          {
            error:
              "Subject and message are required.",
          },
          400
        );
      }
    } else {
      switch (
        hotel.status
      ) {
        case "approved":
          subject =
            "Your StaySaudi hotel has been approved";

          title =
            "Hotel Application Approved";

          message =
            `Congratulations. ${hotel.hotel_name} has been approved by StaySaudi. You can now continue with hotel activation and management.`;

          break;

        case "active":
          subject =
            "Your StaySaudi hotel is now active";

          title =
            "Hotel Activated";

          message =
            `${hotel.hotel_name} is now active on StaySaudi. Your hotel management features are available and the property can be published according to platform rules.`;

          break;

        case "rejected":
          subject =
            "Update regarding your StaySaudi application";

          title =
            "Hotel Application Rejected";

          message =
            `Your application for ${hotel.hotel_name} was rejected. Reason: ${
              hotel.rejection_reason ||
              "Please contact StaySaudi administration for further information."
            }`;

          break;

        case "additional_info_required":
          subject =
            "Additional information required for your StaySaudi hotel";

          title =
            "Additional Information Required";

          message =
            `StaySaudi requires additional information for ${hotel.hotel_name}. Requested information: ${
              hotel.requested_changes ||
              "Please review your hotel application and update the requested information."
            }`;

          break;

        case "suspended":
          subject =
            "Your StaySaudi hotel has been suspended";

          title =
            "Hotel Suspended";

          message =
            `${hotel.hotel_name} has been suspended. Please contact StaySaudi administration if you require further information.`;

          break;

        default:
          return jsonResponse(
            {
              error:
                `No email template is configured for status: ${hotel.status}`,
            },
            400
          );
      }
    }

    const safeHotelName =
      escapeHtml(
        hotel.hotel_name
      );

    const safeTitle =
      escapeHtml(title);

    const safeMessage =
      escapeHtml(message);

    /*
     * RESEND_FROM_EMAIL can be added
     * later after verifying StaySaudi domain.
     */
    const fromEmail =
      Deno.env.get(
        "RESEND_FROM_EMAIL"
      ) ||
      "StaySaudi <onboarding@resend.dev>";

    const resendResponse =
      await fetch(
        "https://api.resend.com/emails",
        {
          method: "POST",

          headers: {
            Authorization:
              `Bearer ${RESEND_API_KEY}`,

            "Content-Type":
              "application/json",
          },

          body:
            JSON.stringify({
              from:
                fromEmail,

              to: [
                recipientEmail,
              ],

              subject,

              html: `
                <!DOCTYPE html>
                <html>
                  <body
                    style="
                      margin:0;
                      padding:0;
                      background:#f5f7f6;
                      font-family:Arial,sans-serif;
                      color:#1f2937;
                    "
                  >
                    <div
                      style="
                        max-width:600px;
                        margin:40px auto;
                        background:#ffffff;
                        border-radius:18px;
                        overflow:hidden;
                        border:1px solid #e5e7eb;
                      "
                    >
                      <div
                        style="
                          background:#0f766e;
                          padding:28px;
                          color:white;
                        "
                      >
                        <div
                          style="
                            font-size:22px;
                            font-weight:800;
                          "
                        >
                          StaySaudi
                        </div>

                        <div
                          style="
                            margin-top:6px;
                            opacity:.85;
                          "
                        >
                          Saudi Hotel Booking Platform
                        </div>
                      </div>

                      <div
                        style="
                          padding:32px;
                        "
                      >
                        <h2
                          style="
                            margin-top:0;
                            font-size:22px;
                          "
                        >
                          ${safeTitle}
                        </h2>

                        <p
                          style="
                            line-height:1.7;
                            color:#4b5563;
                          "
                        >
                          ${safeMessage}
                        </p>

                        <div
                          style="
                            margin-top:24px;
                            padding:16px;
                            border-radius:12px;
                            background:#f0fdfa;
                          "
                        >
                          <strong>
                            Hotel
                          </strong>

                          <br />

                          ${safeHotelName}
                        </div>

                        <p
                          style="
                            margin-top:28px;
                            font-size:13px;
                            color:#9ca3af;
                          "
                        >
                          This is an automated notification from StaySaudi.
                        </p>
                      </div>
                    </div>
                  </body>
                </html>
              `,
            }),
        }
      );

    const resendData =
      await resendResponse.json();

    if (
      !resendResponse.ok
    ) {
      console.error(
        "Resend error:",
        resendData
      );

      return jsonResponse(
        {
          error:
            resendData?.message ||
            "Email could not be sent.",

          resend:
            resendData,
        },
        resendResponse.status
      );
    }

    return jsonResponse({
      success: true,
      emailId:
        resendData?.id,
      recipient:
        recipientEmail,
      actualOwnerEmail:
        ownerEmail,
      testMode:
        Boolean(
          TEST_RECIPIENT_EMAIL
        ),
      status:
        hotel.status,
    });
  } catch (error) {
    console.error(
      "send-hotel-status-email error:",
      error
    );

    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unknown server error.",
      },
      500
    );
  }
});