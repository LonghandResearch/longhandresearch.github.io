import numpy as np, json
from math import erf, sqrt, log
def parse(s): return [float(x.split(':')[1]) for x in s.split(',')]
gs10=parse(open('gs10.txt').read()); brent=parse(open('brent.txt').read()); usd=parse(open('usd.txt').read())
Phi=lambda z:0.5*(1+erf(z/sqrt(2)))
def band(sd,h): return 2*Phi(h/sd)-1
out={}
# 12m changes, overlapping monthly windows
d10=np.array(gs10[12:])-np.array(gs10[:-12]); sd10=d10.std(ddof=1)*100
lb=np.log(np.array(brent[12:])/np.array(brent[:-12])); sdb=lb.std(ddof=1)
lu=np.log(np.array(usd[12:])/np.array(usd[:-12])); sdu=lu.std(ddof=1)
out['US10Y 12m change sd bp (GS10 monthly avg, 2015-12..2026-11)']=round(sd10,1)
out['Brent 12m log change sd (monthly avg)']=round(sdb,3)
out['Broad USD 12m log change sd (2015-12..2026-02)']=round(sdu,3)
out['P(US10Y within +-25bp of base)']=round(band(sd10,25),3)
out['P(Fed funds within +-25bp) n/a']='policy rate is discrete; not tested'
out['P(Brent within +-10%)']=round(band(sdb,log(1.1)),3)
out['P(DXY within +-3%) using broad USD vol']=round(band(sdu,log(1.03)),3)
# also excluding 2020-2022 for brent robustness
eq={'Japan':13.99,'Taiwan':24.15,'Korea':33.30,'China':24.05,'India':19.62,'Europe':16.24,'USA':15.62,'Indonesia':21.34}
for k,v in eq.items(): out[f'P({k} index within +-5% of base), MSCI 10Y sd {v}%']=round(band(v/100,log(1.05)),3)
# gold n/a
json.dump(out,open('band_check.json','w'),indent=1); print(json.dumps(out,indent=1))
