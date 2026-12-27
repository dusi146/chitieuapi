export interface BankItem {
  id: string;
  code: string;
  name: string;
  shortName: string;
}

export const VIETNAM_BANKS: BankItem[] = [
  { id: 'MB', code: 'MBBANK', name: 'Ngân hàng Quân Đội', shortName: 'MBBank' },
  { id: 'VCB', code: 'VIETCOMBANK', name: 'Ngân hàng Ngoại Thương Việt Nam', shortName: 'Vietcombank' },
  { id: 'TCB', code: 'TECHCOMBANK', name: 'Ngân hàng Kỹ Thương Việt Nam', shortName: 'Techcombank' },
  { id: 'ACB', code: 'ACB', name: 'Ngân hàng Á Châu', shortName: 'ACB' },
  { id: 'VPB', code: 'VPBANK', name: 'Ngân hàng Việt Nam Thịnh Vượng', shortName: 'VPBank' },
  { id: 'TPB', code: 'TPBANK', name: 'Ngân hàng Tiên Phong', shortName: 'TPBank' },
  { id: 'BIDV', code: 'BIDV', name: 'Ngân hàng Đầu tư & Phát triển', shortName: 'BIDV' },
  { id: 'VBA', code: 'AGRIBANK', name: 'Ngân hàng Nông nghiệp & PTNT', shortName: 'Agribank' },
  { id: 'STB', code: 'SACOMBANK', name: 'Ngân hàng Sài Gòn Thương Tín', shortName: 'Sacombank' },
  { id: 'VIB', code: 'VIB', name: 'Ngân hàng Quốc Tế', shortName: 'VIB' },
  { id: 'OCB', code: 'OCB', name: 'Ngân hàng Phương Đông', shortName: 'OCB' },
  { id: 'SEAB', code: 'SEABANK', name: 'Ngân hàng Đông Nam Á', shortName: 'SeABank' },
  { id: 'MSB', code: 'MSB', name: 'Ngân hàng Hàng Hải', shortName: 'MSB' },
  { id: 'SHB', code: 'SHB', name: 'Ngân hàng Sài Gòn - Hà Nội', shortName: 'SHB' },
  { id: 'LPB', code: 'LPBANK', name: 'Ngân hàng Lộc Phát', shortName: 'LPBank' },
  { id: 'CAKE', code: 'CAKE', name: 'Ngân hàng số CAKE by VPBank', shortName: 'CAKE' },
  { id: 'TIMO', code: 'TIMO', name: 'Ngân hàng số Timo by BVBank', shortName: 'Timo' },
];
