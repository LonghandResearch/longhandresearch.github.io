"""History-consistent grading bands for framework targets (decision P1: widen bands, keep stated odds).
12-month changes over overlapping monthly windows. Equity sd: MSCI 10Y annualised USD sd (factsheets 30 Nov 2026).
Width h solves 2*Phi(h/sd)-1 = stated probability; level targets use log changes, yields use bp changes."""
import numpy as np, json, csv
from statistics import NormalDist
N=NormalDist()
def ser(f): return np.array([float(x) for x in open(f).read().replace('\n','').split(',') if x])
def parse(s): return np.array([float(x.split(':')[1]) for x in s.split(',')])
def sdlog(a): return np.log(a[12:]/a[:-12]).std(ddof=1)
def sdbp(a): return ((a[12:]-a[:-12])*100).std(ddof=1)
z=lambda p: N.inv_cdf((1+p)/2)
gs10=parse(open('gs10.txt').read()); brent=parse(open('brent.txt').read()); usd=parse(open('usd.txt').read())
src={
 'G-JP':('log',0.1399,'MSCI Japan 10Y sd 13.99%',55,'±5%'),
 'G-TW':('log',0.2415,'MSCI Taiwan 10Y sd 24.15%',55,'±5%'),
 'G-KR':('log',0.3330,'MSCI Korea 10Y sd 33.30%',50,'±5%'),
 'G-CN':('log',0.2405,'MSCI China 10Y sd 24.05%',55,'±5%'),
 'G-IN':('log',0.1962,'MSCI India 10Y sd 19.62%',55,'±5%'),
 'G-EU':('log',0.1624,'MSCI Europe 10Y sd 16.24%',55,'±5%'),
 'G-UST':('bp',sdbp(gs10),'FRED GS10 monthly, 2015-12..2026-11',55,'±25bp'),
 'G-BUND':('bp',sdbp(ser('bands/bund.txt')),'FRED IRLTLT01DEM156N, 2015-12..2026-10',55,'±25bp'),
 'G-JGB':('bp',sdbp(ser('bands/jgb.txt')),'FRED IRLTLT01JPM156N, 2015-12..2026-10',55,'±25bp'),
 'G-DXY':('log',sdlog(usd),'FRED DTWEXBGS month-ends (broad USD proxy), 2015-12..2026-02',50,'±3%'),
 'G-IDR':('log',0.0430,'OECD via FRED CCUSSP02IDM650N, 2016-12..2023-12',50,'±3%'),
 'G-BRENT':('log',sdlog(brent),'FRED MCOILBRENTEU monthly, 2015-12..2026-11',50,'±10%'),
 'G-CU':('log',sdlog(ser('bands/copper.txt')),'IMF via FRED PCOPPUSDM, 2015-12..2026-10',50,'±10%'),
 'G-AL':('log',sdlog(ser('bands/aluminium.txt')),'IMF via FRED PALUMUSDM, 2015-12..2026-10',50,'±10%'),
 'G-NI':('log',sdlog(ser('bands/nickel.txt')),'IMF via FRED PNICKUSDM, 2015-12..2026-10',55,'±10%'),
 'G-COAL':('log',sdlog(ser('bands/coal.txt')),'IMF via FRED PCOALAUUSDM (Australian coal), 2015-12..2026-10',50,'±10%'),
}
rows=[]
for k,(kind,sd,s,p,old) in src.items():
    pr=p/100
    if kind=='log':
        oldh=float(old.strip('±%'))/100
        hit_old=2*N.cdf(np.log(1+oldh)/sd)-1
        h=z(pr)*sd; new=f'±{h*100:.1f}%'   # half-width in log units, quoted as %, same convention as Part D section 9
        # keep old band if it already supports the stated odds (within 3 pts)
    else:
        oldh=25; hit_old=2*N.cdf(oldh/sd)-1; h=z(pr)*sd; new=f'±{h:.0f}bp'
    keep = hit_old*100 >= p-3
    rows.append(dict(forecast_id=k,stated_probability_pct=p,old_band=old,history_sd=round(float(sd),4),sd_unit=kind,history_source=s,
                     old_band_hit_rate_pct=round(hit_old*100,1),new_band=(old if keep else new),changed=(not keep)))
for k,why in (('G-FED','policy rate moves in 25bp steps; a ±25bp band around a discrete level is not comparable; unchanged'),
              ('G-GOLD','no free monthly gold series on FRED/IMF readable here: not found; unchanged pending data'),
              ('G-MSCI','binary event, no band')):
    rows.append(dict(forecast_id=k,stated_probability_pct='',old_band='',history_sd='',sd_unit='',history_source=why,old_band_hit_rate_pct='',new_band='unchanged',changed=False))
with open('bands/widened_bands.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
for r in rows: print(r['forecast_id'],r['stated_probability_pct'],r['old_band'],r['old_band_hit_rate_pct'],'->',r['new_band'],r['history_sd'])
