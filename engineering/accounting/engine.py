"""Sanitized accounting core adapted from a private reporting prototype.
Only synthetic journals should be used in this public demo.
"""
from __future__ import annotations
import csv
import hashlib
from collections import defaultdict
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path
import re

TYPES={'ASET','LIABILITAS','EKUITAS','PENDAPATAN','BEBAN'}
FLOWS={'OPERASI','INVESTASI','PENDANAAN'}
CODES=re.compile(r'^[A-Za-z0-9_.-]{2,35}$')
D=Decimal

def money(raw):
    if isinstance(raw,bool): raise ValueError('Nilai salah')
    try:
        value=D(str(raw).strip())
    except (InvalidOperation,TypeError,ValueError) as e: raise ValueError('Nominal bukan angka; gunakan 100000, bukan Rp100.000') from e
    if not value.is_finite() or value.as_tuple().exponent < -2:
        raise ValueError('Nominal tidak valid atau memiliki >2 desimal')
    return value

def rupiah(amount):
    n=money(amount)
    s=f'{n:,.2f}'.replace(',','_').replace('.',',').replace('_','.')
    return 'Rp'+s[:-3] if s.endswith(',00') else 'Rp'+s

def rows(path):
    path=Path(path)
    with path.open('r',encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))

def digest(path):
    h=hashlib.sha256()
    with Path(path).open('rb') as f:
        for part in iter(lambda:f.read(1024*1024),b''): h.update(part)
    return h.hexdigest()

def accounts_load(path):
    data={}
    items=rows(path)
    if not items: raise ValueError('Daftar akun kosong')
    for n,row in enumerate(items,2):
        code=(row.get('kode') or '').strip()
        if not CODES.fullmatch(code) or code in data: raise ValueError(f'Daftar akun baris {n}: kode kosong/duplikat/salah')
        typ=(row.get('kelompok') or '').strip().upper()
        if typ not in TYPES: raise ValueError(f'Daftar akun baris {n}: kelompok tidak dikenal')
        cash=(row.get('kas') or 'TIDAK').strip().upper()=='YA'
        if cash and typ!='ASET': raise ValueError('Akun kas harus ASET')
        flow=(row.get('arus_kas') or '').strip().upper()
        if flow and flow not in FLOWS: raise ValueError('Klasifikasi arus kas tidak dikenal')
        if not cash and not flow: raise ValueError(f'Akun {code}: wajib isi arus_kas agar tidak menebak')
        name=(row.get('nama') or '').strip()
        if not name: raise ValueError(f'Akun {code} tidak bernama')
        sub=(row.get('subkelompok') or '').strip().upper()
        data[code]={'nama':name,'kelompok':typ,'kas':cash,'arus_kas':flow,'subkelompok':sub}
    if not any(a['kas'] for a in data.values()): raise ValueError('Tidak ada rekening kas/bank')
    return data

def journal_load(path, chart, *, through):
    entries=[]; seen=set(); raw=rows(path)
    if not raw: raise ValueError('Jurnal kosong')
    for index,r in enumerate(raw,2):
        try: day=date.fromisoformat((r.get('tanggal') or '').strip())
        except ValueError as e: raise ValueError(f'Jurnal baris {index}: tanggal harus YYYY-MM-DD') from e
        if day>through: continue
        debit=(r.get('akun_debit') or '').strip()
        credit=(r.get('akun_kredit') or '').strip()
        if debit not in chart or credit not in chart or debit==credit:
            raise ValueError(f'Jurnal baris {index}: akun debit/kredit salah atau sama')
        amount=money(r.get('nominal',''))
        if amount<=0: raise ValueError(f'Jurnal baris {index}: nominal harus positif')
        ref=(r.get('referensi_bukti') or '').strip()
        no=(r.get('nomor_bukti') or '').strip()
        if not ref or not no: raise ValueError(f'Jurnal baris {index}: referensi bukti dan nomor wajib')
        signature=(str(day),no,debit,credit,str(amount.normalize()),ref)
        if signature in seen: raise ValueError(f'Jurnal baris {index}: duplikat transaksi')
        seen.add(signature)
        entries.append({'tanggal':day,'nomor':no,'debit':debit,'kredit':credit,'nominal':amount,
                        'uraian':(r.get('uraian') or '').strip(),'referensi_bukti':ref})
    if not entries: raise ValueError('Tidak ada transaksi sampai akhir periode')
    return entries

def balance(entries,chart,through,after=None):
    b=defaultdict(lambda:D(0))
    for j in entries:
        if j['tanggal']>through or (after is not None and j['tanggal']<=after):continue
        b[j['debit']]+=j['nominal'];b[j['kredit']]-=j['nominal']
    # debit positive by convention, liabilities / equity / revenue naturally credit positive
    return {code:(b[code] if acct['kelompok'] in ('ASET','BEBAN') else -b[code])
            for code,acct in chart.items()}

def _group(bs, chart, typ):
    return [[code,chart[code]['nama'],v] for code,v in bs.items() if chart[code]['kelompok']==typ and v!=0]

def _sum_lines(lines):return sum((r[2] for r in lines),D(0))

def create_statements(accounts_csv,journal_csv,period_start,period_end):
    start=date.fromisoformat(str(period_start));end=date.fromisoformat(str(period_end))
    if end<start:raise ValueError('Akhir periode lebih awal dari awal')
    chart=accounts_load(accounts_csv)
    entries=journal_load(journal_csv,chart,through=end)
    full=balance(entries,chart,end)
    prior=balance(entries,chart,start.fromordinal(start.toordinal()-1))
    current=balance(entries,chart,end,after=start.fromordinal(start.toordinal()-1))
    assets=_group(full,chart,'ASET');liabs=_group(full,chart,'LIABILITAS');capital=_group(full,chart,'EKUITAS')
    revenue=_group(current,chart,'PENDAPATAN');cost=[x for x in _group(current,chart,'BEBAN') if chart[x[0]]['subkelompok']=='HPP'];
    expense=[x for x in _group(current,chart,'BEBAN') if chart[x[0]]['subkelompok']!='HPP']
    laba_kotor=_sum_lines(revenue)-_sum_lines(cost)
    laba_bersih=laba_kotor-_sum_lines(expense)
    laba_sebelumnya=sum((v for c,v in prior.items() if chart[c]['kelompok']=='PENDAPATAN'),D(0))-sum((v for c,v in prior.items() if chart[c]['kelompok']=='BEBAN'),D(0))
    asset_total=_sum_lines(assets);liab_total=_sum_lines(liabs)
    equity_total=_sum_lines(capital)+laba_sebelumnya+laba_bersih
    if asset_total!=liab_total+equity_total:
        raise ValueError('Neraca tidak seimbang — jangan menerbitkan laporan')
    prior_equity=sum((v for c,v in prior.items() if chart[c]['kelompok']=='EKUITAS'),D(0))+laba_sebelumnya
    moves=_group(current,chart,'EKUITAS')
    if prior_equity+_sum_lines(moves)+laba_bersih!=equity_total:
        raise ValueError('Perubahan ekuitas tidak merekonsiliasi neraca')
    by_flow={k:{'masuk':D(0),'keluar':D(0)} for k in FLOWS}
    for j in entries:
        if not(start<=j['tanggal']<=end):continue
        cash_dr=chart[j['debit']]['kas'];cash_cr=chart[j['kredit']]['kas']
        if cash_dr and cash_cr:continue # Internal cash-account transfer
        if cash_dr or cash_cr:
            counter=j['kredit'] if cash_dr else j['debit']
            category=chart[counter]['arus_kas']
            if not category:raise ValueError('Klasifikasi arus kas wajib pada '+counter)
            by_flow[category]['masuk' if cash_dr else 'keluar']+=j['nominal']
    opening=sum((v for c,v in prior.items() if chart[c]['kas']),D(0))
    closing=sum((v for c,v in full.items() if chart[c]['kas']),D(0))
    net_cash=sum((x['masuk']-x['keluar'] for x in by_flow.values()),D(0))
    if opening+net_cash!=closing:raise ValueError('Arus kas tidak merekonsiliasi saldo')
    report={
     'identitas':{'periode_awal':str(start),'periode_akhir':str(end),'mata_uang':'IDR',
                  'status':'DRAFT_UNAUDITED','transaksi_diproses':len(entries),
                  'sumber':{'daftar_akun_sha256':digest(accounts_csv),'jurnal_sha256':digest(journal_csv)}},
     'neraca':{'aset':assets,'total_aset':asset_total,'liabilitas':liabs,'total_liabilitas':liab_total,
               'ekuitas_akun':capital,'laba_ditahan_periode_sebelumnya':laba_sebelumnya,
               'laba_periode_berjalan':laba_bersih,'total_ekuitas':equity_total,'total_liabilitas_dan_ekuitas':liab_total+equity_total},
     'laba_rugi':{'pendapatan':revenue,'total_pendapatan':_sum_lines(revenue),'hpp':cost,
                 'total_hpp':_sum_lines(cost),'laba_kotor':laba_kotor,'beban_operasional':expense,
                 'total_beban_operasional':_sum_lines(expense),'laba_bersih':laba_bersih},
     'arus_kas':{'saldo_awal':opening,'aktivitas':by_flow,'kenaikan_penurunan_bersih':net_cash,'saldo_akhir':closing},
     'perubahan_ekuitas':{'ekuitas_awal':prior_equity,'mutasi_akun_ekuitas':moves,
                         'laba_bersih':laba_bersih,'ekuitas_akhir':equity_total},
     'catatan':[
         'Dasar penyusunan: jurnal berpasangan menurut daftar akun yang disediakan oleh source ledger.',
         'Angka belum terverifikasi terhadap mutasi bank, invoice, stok fisik, atau bukti transaksi asli oleh independent reviewer.',
         'Tanggal neraca adalah akhir periode, sedangkan laba rugi, arus kas, dan perubahan ekuitas adalah untuk periode tersebut.',
         'Metode arus kas langsung dari transaksi akun kas/bank; perpindahan sesama rekening kas tidak dihitung dua kali.',
         'Status selalu DRAFT sampai ada audit independen independent reviewer dan persetujuan pemilik.',
         'Laporan hanya lengkap jika source ledger menyerahkan seluruh jurnal, saldo awal, dan klasifikasi akun yang benar. Tanpa itu jangan klaim laporan keuangan lengkap.',
         'Pelunasan piutang bukan pendapatan baru; penerimaan pinjaman bukan pendapatan usaha; transfer antarbank bukan arus kas eksternal.'
     ]}
    return report

def public_data(d):
    if isinstance(d,D):return str(d)
    if isinstance(d,dict):return {k:public_data(v) for k,v in d.items()}
    if isinstance(d,list):return [public_data(x) for x in d]
    return d
