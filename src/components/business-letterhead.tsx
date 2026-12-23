import Image from "next/image";

export function BusinessLetterhead() {
  return <header className="document-letterhead">
    <Image src="/brand/desires-mark.png" alt="Desires Investment mark" width={78} height={78} priority />
    <div className="document-letterhead-title">
      <h1>DESIRES INVESTMENT LIMITED</h1>
      <p>(FEEDS DIVISION) <span>RC 320765</span></p>
    </div>
    <address>
      Desires Avenue, Oko-Oluwo, Ota-Agbowa<br />
      C/O Shop PD33&amp;34, Ayangburen Market Complex<br />
      Sabo&apos; Ikorodu, Lagos. P.O. Box 72, Ikorodu, Nigeria<br />
      Tel: 0701 393 3606, 0803 716 4233<br />
      www.desires-limited.com<br />
      VAT No: IDV10002320765
    </address>
  </header>;
}
