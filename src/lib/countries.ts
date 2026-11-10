export type Country = {
  name: string;
  code: string;
  symbol: string;
};

const RAW = `
Afghanistan|AFN|؋
Albania|ALL|L
Algeria|DZD|د.ج
Andorra|EUR|€
Angola|AOA|Kz
Antigua and Barbuda|XCD|$
Argentina|ARS|$
Armenia|AMD|֏
Australia|AUD|$
Austria|EUR|€
Azerbaijan|AZN|₼
Bahamas|BSD|$
Bahrain|BHD|.د.ب
Bangladesh|BDT|৳
Barbados|BBD|$
Belarus|BYN|Br
Belgium|EUR|€
Belize|BZD|$
Benin|XOF|Fr
Bhutan|BTN|Nu.
Bolivia|BOB|Bs
Bosnia and Herzegovina|BAM|KM
Botswana|BWP|P
Brazil|BRL|R$
Brunei|BND|$
Bulgaria|EUR|€
Burkina Faso|XOF|Fr
Burundi|BIF|Fr
Cabo Verde|CVE|$
Cambodia|KHR|៛
Cameroon|XAF|Fr
Canada|CAD|$
Central African Republic|XAF|Fr
Chad|XAF|Fr
Chile|CLP|$
China|CNY|¥
Colombia|COP|$
Comoros|KMF|Fr
Congo|XAF|Fr
Costa Rica|CRC|₡
Croatia|EUR|€
Cuba|CUP|$
Cyprus|EUR|€
Czechia|CZK|Kč
Democratic Republic of the Congo|CDF|Fr
Denmark|DKK|kr
Djibouti|DJF|Fr
Dominica|XCD|$
Dominican Republic|DOP|$
Ecuador|USD|$
Egypt|EGP|E£
El Salvador|USD|$
Equatorial Guinea|XAF|Fr
Eritrea|ERN|Nfk
Estonia|EUR|€
Eswatini|SZL|L
Ethiopia|ETB|Br
Fiji|FJD|$
Finland|EUR|€
France|EUR|€
Gabon|XAF|Fr
Gambia|GMD|D
Georgia|GEL|₾
Germany|EUR|€
Ghana|GHS|₵
Greece|EUR|€
Grenada|XCD|$
Guatemala|GTQ|Q
Guinea|GNF|Fr
Guinea-Bissau|XOF|Fr
Guyana|GYD|$
Haiti|HTG|G
Honduras|HNL|L
Hong Kong|HKD|$
Hungary|HUF|Ft
Iceland|ISK|kr
India|INR|₹
Indonesia|IDR|Rp
Iran|IRR|﷼
Iraq|IQD|ع.د
Ireland|EUR|€
Israel|ILS|₪
Italy|EUR|€
Jamaica|JMD|$
Japan|JPY|¥
Jordan|JOD|د.ا
Kazakhstan|KZT|₸
Kenya|KES|KSh
Kiribati|AUD|$
Kosovo|EUR|€
Kuwait|KWD|د.ك
Kyrgyzstan|KGS|с
Laos|LAK|₭
Latvia|EUR|€
Lebanon|LBP|ل.ل
Lesotho|LSL|L
Liberia|LRD|$
Libya|LYD|ل.د
Liechtenstein|CHF|Fr
Lithuania|EUR|€
Luxembourg|EUR|€
Macau|MOP|P
Madagascar|MGA|Ar
Malawi|MWK|MK
Malaysia|MYR|RM
Maldives|MVR|Rf
Mali|XOF|Fr
Malta|EUR|€
Marshall Islands|USD|$
Mauritania|MRU|UM
Mauritius|MUR|₨
Mexico|MXN|$
Micronesia|USD|$
Moldova|MDL|L
Monaco|EUR|€
Mongolia|MNT|₮
Montenegro|EUR|€
Morocco|MAD|د.م.
Mozambique|MZN|MT
Myanmar|MMK|K
Namibia|NAD|$
Nauru|AUD|$
Nepal|NPR|₨
Netherlands|EUR|€
New Zealand|NZD|$
Nicaragua|NIO|C$
Niger|XOF|Fr
Nigeria|NGN|₦
North Korea|KPW|₩
North Macedonia|MKD|ден
Norway|NOK|kr
Oman|OMR|ر.ع.
Pakistan|PKR|₨
Palau|USD|$
Palestine|ILS|₪
Panama|PAB|B/.
Papua New Guinea|PGK|K
Paraguay|PYG|₲
Peru|PEN|S/
Philippines|PHP|₱
Poland|PLN|zł
Portugal|EUR|€
Qatar|QAR|ر.ق
Romania|RON|lei
Russia|RUB|₽
Rwanda|RWF|Fr
Saint Kitts and Nevis|XCD|$
Saint Lucia|XCD|$
Saint Vincent and the Grenadines|XCD|$
Samoa|WST|T
San Marino|EUR|€
Sao Tome and Principe|STN|Db
Saudi Arabia|SAR|﷼
Senegal|XOF|Fr
Serbia|RSD|дин.
Seychelles|SCR|₨
Sierra Leone|SLE|Le
Singapore|SGD|$
Slovakia|EUR|€
Slovenia|EUR|€
Solomon Islands|SBD|$
Somalia|SOS|Sh
South Africa|ZAR|R
South Korea|KRW|₩
South Sudan|SSP|£
Spain|EUR|€
Sri Lanka|LKR|₨
Sudan|SDG|ج.س.
Suriname|SRD|$
Sweden|SEK|kr
Switzerland|CHF|Fr
Syria|SYP|£
Taiwan|TWD|NT$
Tajikistan|TJS|SM
Tanzania|TZS|Sh
Thailand|THB|฿
Timor-Leste|USD|$
Togo|XOF|Fr
Tonga|TOP|T$
Trinidad and Tobago|TTD|$
Tunisia|TND|د.ت
Turkey|TRY|₺
Turkmenistan|TMT|m
Tuvalu|AUD|$
Uganda|UGX|Sh
Ukraine|UAH|₴
United Arab Emirates|AED|د.إ
United Kingdom|GBP|£
United States|USD|$
Uruguay|UYU|$
Uzbekistan|UZS|soʻm
Vanuatu|VUV|Vt
Vatican City|EUR|€
Venezuela|VES|Bs
Vietnam|VND|₫
Yemen|YER|﷼
Zambia|ZMW|ZK
Zimbabwe|USD|$
`;

export const COUNTRIES: Country[] = RAW.trim()
  .split('\n')
  .map((line) => {
    const [name, code, symbol] = line.split('|');
    return { name, code, symbol };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

export function currencyLabel(country: Pick<Country, 'code' | 'symbol'>) {
  return `${country.code} ${country.symbol}`;
}

const ISO = `
Afghanistan|AF
Albania|AL
Algeria|DZ
Andorra|AD
Angola|AO
Antigua and Barbuda|AG
Argentina|AR
Armenia|AM
Australia|AU
Austria|AT
Azerbaijan|AZ
Bahamas|BS
Bahrain|BH
Bangladesh|BD
Barbados|BB
Belarus|BY
Belgium|BE
Belize|BZ
Benin|BJ
Bhutan|BT
Bolivia|BO
Bosnia and Herzegovina|BA
Botswana|BW
Brazil|BR
Brunei|BN
Bulgaria|BG
Burkina Faso|BF
Burundi|BI
Cabo Verde|CV
Cambodia|KH
Cameroon|CM
Canada|CA
Central African Republic|CF
Chad|TD
Chile|CL
China|CN
Colombia|CO
Comoros|KM
Congo|CG
Costa Rica|CR
Croatia|HR
Cuba|CU
Cyprus|CY
Czechia|CZ
Democratic Republic of the Congo|CD
Denmark|DK
Djibouti|DJ
Dominica|DM
Dominican Republic|DO
Ecuador|EC
Egypt|EG
El Salvador|SV
Equatorial Guinea|GQ
Eritrea|ER
Estonia|EE
Eswatini|SZ
Ethiopia|ET
Fiji|FJ
Finland|FI
France|FR
Gabon|GA
Gambia|GM
Georgia|GE
Germany|DE
Ghana|GH
Greece|GR
Grenada|GD
Guatemala|GT
Guinea|GN
Guinea-Bissau|GW
Guyana|GY
Haiti|HT
Honduras|HN
Hong Kong|HK
Hungary|HU
Iceland|IS
India|IN
Indonesia|ID
Iran|IR
Iraq|IQ
Ireland|IE
Israel|IL
Italy|IT
Jamaica|JM
Japan|JP
Jordan|JO
Kazakhstan|KZ
Kenya|KE
Kiribati|KI
Kosovo|XK
Kuwait|KW
Kyrgyzstan|KG
Laos|LA
Latvia|LV
Lebanon|LB
Lesotho|LS
Liberia|LR
Libya|LY
Liechtenstein|LI
Lithuania|LT
Luxembourg|LU
Macau|MO
Madagascar|MG
Malawi|MW
Malaysia|MY
Maldives|MV
Mali|ML
Malta|MT
Marshall Islands|MH
Mauritania|MR
Mauritius|MU
Mexico|MX
Micronesia|FM
Moldova|MD
Monaco|MC
Mongolia|MN
Montenegro|ME
Morocco|MA
Mozambique|MZ
Myanmar|MM
Namibia|NA
Nauru|NR
Nepal|NP
Netherlands|NL
New Zealand|NZ
Nicaragua|NI
Niger|NE
Nigeria|NG
North Korea|KP
North Macedonia|MK
Norway|NO
Oman|OM
Pakistan|PK
Palau|PW
Palestine|PS
Panama|PA
Papua New Guinea|PG
Paraguay|PY
Peru|PE
Philippines|PH
Poland|PL
Portugal|PT
Qatar|QA
Romania|RO
Russia|RU
Rwanda|RW
Saint Kitts and Nevis|KN
Saint Lucia|LC
Saint Vincent and the Grenadines|VC
Samoa|WS
San Marino|SM
Sao Tome and Principe|ST
Saudi Arabia|SA
Senegal|SN
Serbia|RS
Seychelles|SC
Sierra Leone|SL
Singapore|SG
Slovakia|SK
Slovenia|SI
Solomon Islands|SB
Somalia|SO
South Africa|ZA
South Korea|KR
South Sudan|SS
Spain|ES
Sri Lanka|LK
Sudan|SD
Suriname|SR
Sweden|SE
Switzerland|CH
Syria|SY
Taiwan|TW
Tajikistan|TJ
Tanzania|TZ
Thailand|TH
Timor-Leste|TL
Togo|TG
Tonga|TO
Trinidad and Tobago|TT
Tunisia|TN
Turkey|TR
Turkmenistan|TM
Tuvalu|TV
Uganda|UG
Ukraine|UA
United Arab Emirates|AE
United Kingdom|GB
United States|US
Uruguay|UY
Uzbekistan|UZ
Vanuatu|VU
Vatican City|VA
Venezuela|VE
Vietnam|VN
Yemen|YE
Zambia|ZM
Zimbabwe|ZW
`;

const ISO_CODES: Record<string, string> = Object.fromEntries(
  ISO.trim()
    .split('\n')
    .map((line) => {
      const [name, code] = line.split('|');
      return [name, code];
    }),
);

export function countryIso(name: string) {
  return ISO_CODES[name] ?? '';
}

export function localizedCountryName(name: string, language: string) {
  const iso = ISO_CODES[name];
  if (!iso || typeof Intl === 'undefined' || typeof Intl.DisplayNames !== 'function') return name;
  try {
    return new Intl.DisplayNames([language], { type: 'region' }).of(iso) ?? name;
  } catch {
    return name;
  }
}

export function regionSummary(name: string, currencyCode: string) {
  const iso = ISO_CODES[name];
  return iso ? `${iso} · ${currencyCode}` : currencyCode;
}
