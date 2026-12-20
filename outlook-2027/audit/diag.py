import csv, numpy as np, json
rows=list(csv.DictReader(open('/mnt/project-files/outlook-2027/predictions-model/outputs/calls.csv')))
p=np.array([float(r['prob_published'])/100 for r in rows])
n=len(p)
exp_brier=np.mean(p*(1-p))
exp_logloss=-np.mean(p*np.log(p)+(1-p)*np.log(1-p))
naive_brier=0.25; naive_ll=np.log(2)
out={'n':n,'expected_brier_if_calibrated':round(exp_brier,4),'expected_logloss_if_calibrated':round(exp_logloss,4),
 'naive_50pct_brier':0.25,'naive_logloss':round(naive_ll,4),
 'expected_brier_skill_vs_50pct':round(1-exp_brier/0.25,3)}
# overconfidence stress: true prob = 0.5 + k*(p-0.5)
for k in [1.0,0.75,0.5,0.25,0.0]:
    q=0.5+k*(p-0.5)
    eb=np.mean(q*(1-p)**2+(1-q)*p**2)
    el=-np.mean(q*np.log(p)+(1-q)*np.log(1-p))
    out[f'if_true_prob_is_{k}_x_stated_distance_from_50: brier']=round(eb,4)
    out[f'if_true_prob_is_{k}_x_stated_distance_from_50: logloss']=round(el,4)
    out[f'if_true_prob_is_{k}_x_stated_distance_from_50: expected_hits']=round(q.sum(),1)
hist=np.histogram(p,bins=[0,0.2,0.4,0.5,0.6,0.7,0.8,1.0001])
out['prob_histogram']={f'{a:.1f}-{b:.1f}':int(c) for a,b,c in zip(hist[1][:-1],hist[1][1:],hist[0])}
# Brent mixture vs history
rng=np.random.default_rng(1); N=400000
st=rng.choice([62,76,100],size=N,p=[.2,.5,.3]); b=st+rng.normal(0,8,N)
lr=np.log(np.maximum(b,5)/84.90)
out['model_brent_end2027_log_change_sd']=round(lr.std(),3)
out['model_brent_p10_p50_p90']=[round(x,1) for x in np.percentile(b,[10,50,90])]
out['model_P_brent_within_10pct_of_76']=round(np.mean((b>=76*0.9)&(b<=76*1.1)),3)
out['hist_brent_12m_log_change_sd_2016_2026']=0.368
json.dump(out,open('model_diag.json','w'),indent=1); print(json.dumps(out,indent=1))
