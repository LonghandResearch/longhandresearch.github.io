"""Longhand Forecast Performance Register.
Writes two separate records that are never merged:
  forecast_register_original.csv  - frozen at publication (one row per forecast, never edited after freeze)
  forecast_register_updates.csv   - append-only; any later change gets its own row with date and reason
Plus forecast_revision_log.csv for pre-publication drafting changes.
Status 'pre-publication' until the user approves v1.0; then FREEZE_DATE is set and originals are locked."""
import csv, json
M='/mnt/project-files/outlook-2027/predictions-model/'
FREEZE_DATE='2026-12-12'   # v1.0 frozen on the edition date (decision log, 12 Dec 2026)
import os, sys
if os.path.exists('forecast_register_original.csv'):
    sys.exit('Original record is frozen (v1.0, 2026-12-12); this script will not overwrite it or the update record.')
VERSION='v1.0'
cols=['forecast_id','series','register_version','publication_date','forecast_variable','event_definition','horizon_end',
'probability_pct','expected_value_p50','p10','p90','unit_note','data_source','evaluation_date','actual_outcome',
'forecast_error','brier','log_loss','label','status','notes']
est={r['id']:r for r in csv.DictReader(open(M+'outputs/estimates.csv'))}
rows=[]
for r in csv.DictReader(open(M+'outputs/scorecard.csv')):
    e=est.get(r['id'],{})
    rows.append({'forecast_id':r['id'],'series':'P (predictions chapter)','register_version':VERSION,'publication_date':FREEZE_DATE or 'pending (model run 2026-12-12)',
      'forecast_variable':e.get('metric','') or r['call'],'event_definition':r['call'],'horizon_end':'2027-12-31',
      'probability_pct':r['probability'],'expected_value_p50':r['p50'],'p10':r['p10'],'p90':r['p90'],'unit_note':'',
      'data_source':r['graded_on'],'evaluation_date':'first official print after 2027-12-31 (see data_source)',
      'actual_outcome':'','forecast_error':'','brier':'','log_loss':'',
      'label':'model output' if r['id'] in est else ('model output (scenario binary)' if r['driver']!='Judgment' else 'analyst judgment'),
      'status':'pre-publication','notes':''})
# Global framework (Part A) targets: base value, its probability, and the grading band as written on PDF p5-6
G=[('G-JP','TOPIX end-2027','4,350',55,'index ±5%','3,870.89 (9 Dec)'),('G-TW','TAIEX end-2027','44,000',55,'index ±5%','36,814 (11 Dec)'),
('G-KR','KOSPI end-2027','5,800',50,'index ±5%','5,064 (11 Dec)'),('G-CN','CSI 300 end-2027','4,350',55,'index ±5%','3,995.85 (9 Dec)'),
('G-IN','Nifty 50 end-2027','27,800',55,'index ±5%','25,963.35 (9 Dec)'),('G-EU','STOXX 600 end-2027','670',55,'index ±5%','643.67 (11 Dec)'),
('G-FED','Fed funds upper bound end-2027','4.75%',55,'±25bp','4.25% (9 Dec)'),('G-UST','US 10Y end-2027','4.75%',55,'±25bp','4.92% (9 Dec)'),
('G-BUND','German 10Y end-2027','3.00%',55,'±25bp','3.12% (11 Dec)'),('G-JGB','Japan 10Y end-2027','2.80%',55,'±25bp','2.54% (11 Dec)'),
('G-DXY','DXY end-2027','101.0',50,'FX ±3%','105.5 (11 Dec)'),('G-IDR','USD/IDR JISDOR end-2027','18,500',50,'FX ±3%','18,423 (11 Dec)'),
('G-BRENT','Brent end-2027, $/bbl','76',50,'commodity ±10%','84.90 (11 Dec)'),('G-GOLD','Gold end-2027, $/oz','4,200',50,'commodity ±10%','3,727 (11 Dec)'),
('G-CU','LME copper end-2027, $/t','12,800',50,'commodity ±10%','12,270 (10 Dec)'),('G-AL','LME aluminium end-2027, $/t','2,850',50,'commodity ±10%','3,080 (10 Dec)'),
('G-NI','LME nickel end-2027, $/t','15,500',55,'commodity ±10%','15,240 (10 Dec)'),('G-COAL','Newcastle coal end-2027, $/t','135',50,'commodity ±10%','159.75 (10 Dec)'),
('G-MSCI','MSCI confirms Standalone for Indonesia by 30 Jun 2027','yes',55,'yes/no','consultation open'),]
for gid,var,base,p,band,now in G:
    rows.append({'forecast_id':gid,'series':'G (global framework)','register_version':VERSION,'publication_date':FREEZE_DATE or 'pending (framework dated 2026-12-11)',
      'forecast_variable':var,'event_definition':(f'31 Dec 2027 close within {band} of base {base}' if band!='yes/no' else var),
      'horizon_end':'2027-12-31' if gid!='G-MSCI' else '2027-06-30','probability_pct':p,'expected_value_p50':base,'p10':'','p90':'',
      'unit_note':f'level at framework date: {now}','data_source':'see framework PDF pp.4-6',
      'evaluation_date':'2027-12-31' if gid!='G-MSCI' else 'MSCI announcement on or before 2027-06-30','actual_outcome':'','forecast_error':'','brier':'','log_loss':'',
      'label':'analyst judgment','status':'pre-publication',
      'notes':'' if band=='yes/no' else 'AUDIT: stated probability is for the base scenario; the grading rule is a band. Event must be redefined before freeze (see audit section on probability definitions).'})
# stances
for gid,mkt,st in [('G-S-JP','Japan','Overweight'),('G-S-TW','Taiwan','Overweight'),('G-S-KR','Korea','Neutral'),('G-S-CN','China','Neutral'),('G-S-IN','India','Neutral'),('G-S-EU','Euro area','Underweight')]:
    rows.append({'forecast_id':gid,'series':'G (global framework stance)','register_version':VERSION,'publication_date':FREEZE_DATE or 'pending (framework dated 2026-12-11)',
      'forecast_variable':f'{mkt} 2027 USD total return vs MSCI ACWI','event_definition':f'{st}: OW right if beats ACWI, UW right if lags, N right if within ±5pts','horizon_end':'2027-12-31',
      'probability_pct':'','expected_value_p50':st,'p10':'','p90':'','unit_note':'USD total return','data_source':'MSCI index returns','evaluation_date':'2027-12-31',
      'actual_outcome':'','forecast_error':'','brier':'','log_loss':'','label':'analyst judgment','status':'pre-publication','notes':'AUDIT: no probability attached; add one before freeze so the stance can be Brier-scored.'})
with open('forecast_register_original.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=cols); w.writeheader(); w.writerows(rows)
ucols=['update_id','forecast_id','update_date','field_changed','original_value','updated_value','reason','evidence_source','author']
with open('forecast_register_updates.csv','w',newline='') as f: csv.writer(f).writerow(ucols)
log=[('R1','I9','2026-12-12','probability_pct','45','50','I9 moved to a continuous BI-Rate model with Fed-state dependence','predictions-model/inputs.json (continuous_calls.I9)','Longhand'),
('R2','X8','2026-12-12','event_definition','(earlier draft definition)','Kemendag CPO reference price, 2027 average >= US$950/t; 65%','re-based on an official Indonesian series','predictions-model/README.md','Longhand'),
('R3','U2,S1b','2026-12-12','status','active','retired before publication','duplicated global framework calls / S1b now S14','scorecard intro, PDF p.80','Longhand'),
('R4','E2,E5,X3,X9','2026-12-12','event_definition','(earlier draft)','redefined as true-2027 outcomes','calls must settle on 2027 data','scorecard intro, PDF p.80','Longhand')]
with open('forecast_revision_log_prepublication.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['rev_id','forecast_id','date','field','before','after','reason','evidence','author']); w.writerows(log)
print(len(rows),'rows')
