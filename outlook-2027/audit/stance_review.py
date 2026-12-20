"""Stance review, India and euro area, graded as Part A's rule: 2027 USD total return vs MSCI ACWI.
OW right if beats ACWI; UW right if lags; N right if within ±5 pts.
ACWI expected return = 0.6466*US + 0.3534*(simple average of the six regional USD returns) [L].
US leg is not Longhand's own call (RPT-030 not readable here): two cases, both labelled."""
import json, csv
w_us=0.6466  # MSCI ACWI factsheet, US weight, 30 Nov 2026 [A]
regions=json.load(open('stance_usd_check.json'))
usd={r[0]:r[8] for r in regions}
rest=sum(usd.values())/len(usd)
us_div=1.16  # MSCI USA dividend yield [A]
cases={'US tracks consensus EPS (+16.5%, flat multiple)':16.5+us_div,   # FactSet CY27 EPS growth [C], framework p.6 'returns track EPS'
       'US at half of consensus EPS (+8.25%, flat multiple)':8.25+us_div}  # [L] stress case
out=[]
for cname,us in cases.items():
    acwi=w_us*us+(1-w_us)*rest
    for mk in ('India (N)','Euro area (UW)'):
        r=usd[mk]; gap=r-acwi
        verdict={'OW right':gap>0,'UW right':gap<0,'N right':abs(gap)<=5}
        out.append(dict(case=cname,us_return=round(us,1),acwi_return=round(acwi,1),market=mk,usd_return=r,gap=round(gap,1),**verdict))
# FX sensitivity
spot_eur=1.0766; loc_eu=4.9
fx=[]
for name,v in (('JPMorgan (S)',1.05),('OCBC',1.13),('MUFG / Deutsche (S)',1.15),('LBBW (Part A)',1.17),('Scotiabank',1.20)):
    fx.append(('Euro area',name,v,round(((1+loc_eu/100)*(v/spot_eur)-1)*100,1)))
spot_inr=92.6; loc_in=6.7
for name,v in (('OCBC',92.1),('MUFG',94.5)):
    fx.append(('India',name,v,round(((1+loc_in/100)*(spot_inr/v)-1)*100,1)))
with open('stance_review.csv','w',newline='') as f:
    wr=csv.DictWriter(f,fieldnames=list(out[0])); wr.writeheader(); wr.writerows(out)
with open('stance_review_fx.csv','w',newline='') as f:
    wr=csv.writer(f); wr.writerow(['market','forecaster','end_2027_rate','usd_total_return_pct']); wr.writerows(fx)
print('rest avg',round(rest,1)); [print(o) for o in out]; [print(x) for x in fx]
# euro breakeven FX for neutral zone
for cname,us in cases.items():
    acwi=w_us*us+(1-w_us)*rest
    need=acwi-5
    be=spot_eur*(1+need/100)/(1+loc_eu/100)
    print(cname,'euro needs EUR/USD >=',round(be,3),'to sit within 5 pts')
