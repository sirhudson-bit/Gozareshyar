import { describe, expect, it } from "vitest";
import {
  buildSmsRequest,
  familyBaseUrl,
  normalizePhone,
  parseAsmxResponse,
  parseConsoleResponse,
  parseRestResponse,
  resolveSmsUrl,
  smsErrorMessage
} from "@/lib/sms/melipayamak";

describe("normalizePhone", () => {
  it("accepts the forms people actually type", () => {
    expect(normalizePhone("09123456789")).toBe("09123456789");
    expect(normalizePhone("9123456789")).toBe("09123456789");
    expect(normalizePhone("+989123456789")).toBe("09123456789");
    expect(normalizePhone("00989123456789")).toBe("09123456789");
    expect(normalizePhone("989123456789")).toBe("09123456789");
    expect(normalizePhone("۰۹۱۲۳۴۵۶۷۸۹")).toBe("09123456789");
    expect(normalizePhone("٠٩١٢٣٤٥٦٧٨٩")).toBe("09123456789");
    expect(normalizePhone("0912 345 6789")).toBe("09123456789");
  });

  it("rejects malformed numbers", () => {
    expect(normalizePhone("")).toBe("");
    expect(normalizePhone("12345")).toBe("");
    expect(normalizePhone("08123456789")).toBe("");
    expect(normalizePhone(null)).toBe("");
  });
});

describe("resolveSmsUrl", () => {
  it("never stacks two operations", () => {
    expect(resolveSmsUrl("https://api.payamak-panel.com/api/SendSMS/SendOtp", "SendSMS")).toBe(
      "https://api.payamak-panel.com/api/SendSMS/SendSMS"
    );
    expect(resolveSmsUrl("https://api.payamak-panel.com/api/SendSMS", "SendOtp")).toBe(
      "https://api.payamak-panel.com/api/SendSMS/SendOtp"
    );
  });

  it("appends to a bare base", () => {
    expect(resolveSmsUrl("https://example.com/api", "SendSMS")).toBe("https://example.com/api/SendSMS");
  });

  it("falls back on garbage", () => {
    expect(resolveSmsUrl("not a url", "SendSMS")).toContain("/api/SendSMS/SendSMS");
  });
});

describe("familyBaseUrl", () => {
  it("moves a REST base into the ASMX family", () => {
    expect(familyBaseUrl("https://api.payamak-panel.com/api/SendSMS", "asmx")).toBe("https://api.payamak-panel.com/post/Send.asmx");
  });

  it("keeps an ASMX base for ASMX", () => {
    expect(familyBaseUrl("https://api.payamak-panel.com/post/Send.asmx", "asmx")).toBe(
      "https://api.payamak-panel.com/post/Send.asmx"
    );
  });

  it("keeps a custom host", () => {
    expect(familyBaseUrl("https://sms.example.ir/api/SendSMS", "rest")).toBe("https://sms.example.ir/api/SendSMS");
  });
});

describe("buildSmsRequest", () => {
  it("posts OTP to Send.asmx/SendOtp with form fields", () => {
    const request = buildSmsRequest({
      transport: "asmx",
      baseUrl: "https://api.payamak-panel.com/api/SendSMS",
      username: "u",
      password: "p",
      from: "50004000",
      to: "09123456789",
      text: "123456"
    });
    expect(request.url).toBe("https://api.payamak-panel.com/post/Send.asmx/SendOtp");
    const params = new URLSearchParams(request.body);
    expect(params.get("code")).toBe("123456");
    expect(params.get("username")).toBe("u");
    expect(request.contentType).toContain("x-www-form-urlencoded");
  });

  it("uses the pattern endpoint when a bodyId is configured", () => {
    const request = buildSmsRequest({
      transport: "rest",
      baseUrl: "https://api.payamak-panel.com/api/SendSMS/SendSMS",
      username: "u",
      password: "p",
      from: "50004000",
      to: "09123456789",
      text: "123456",
      bodyId: "12345"
    });
    expect(request.url.endsWith("/BaseServiceNumber")).toBe(true);
    expect(new URLSearchParams(request.body).get("bodyId")).toBe("12345");
  });

  it("puts the console key in the path with a JSON body", () => {
    const request = buildSmsRequest({
      transport: "console",
      baseUrl: "https://console.melipayamak.com/api/send/simple",
      username: "",
      password: "",
      apiKey: "KEY-1",
      from: "50004000",
      to: "09123456789",
      text: "hello"
    });
    expect(request.url).toBe("https://console.melipayamak.com/api/send/simple/KEY-1");
    expect(JSON.parse(request.body).to).toBe("09123456789");
  });
});

describe("response parsers", () => {
  it("reads the ASMX number envelope", () => {
    expect(parseAsmxResponse('<?xml version="1.0"?><string xmlns="http://tempuri.org/">2431</string>')).toMatchObject({
      ok: true,
      providerId: "2431"
    });
  });

  it("maps negative ASMX codes through abs()", () => {
    const result = parseAsmxResponse('<string xmlns="http://tempuri.org/">-2</string>');
    expect(result.ok).toBe(false);
    expect(result.error).toContain("اعتبار");
  });

  it("rejects an HTML docs page with a helpful sentence", () => {
    const result = parseAsmxResponse("<!DOCTYPE html><html><body>docs</body></html>");
    expect(result.ok).toBe(false);
    expect(result.error).toContain("HTML");
  });

  it("parses the legacy REST envelope", () => {
    expect(parseRestResponse(JSON.stringify({ Value: "77", RetStatus: 200, StrRetStatus: "Ok" }))).toMatchObject({
      ok: true,
      providerId: "77"
    });
    const failure = parseRestResponse(JSON.stringify({ Value: "-5", RetStatus: 200, StrRetStatus: "Err" }));
    expect(failure.ok).toBe(false);
    expect(failure.error).toContain("فرستنده");
  });

  it("parses the console envelope", () => {
    expect(parseConsoleResponse(JSON.stringify({ recId: 99 }))).toMatchObject({ ok: true, providerId: "99" });
    expect(parseConsoleResponse(JSON.stringify({ status: "error", message: "bad key" })).ok).toBe(false);
  });

  it("keeps every error message Persian", () => {
    expect(smsErrorMessage(-18)).toContain("گیرنده");
    expect(smsErrorMessage(0)).toContain("نام کاربری");
    expect(smsErrorMessage(-999)).toContain("999");
  });
});
