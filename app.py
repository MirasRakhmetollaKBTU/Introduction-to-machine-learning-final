import csv, io, json, os, secrets, sys
from pathlib import Path
from decimal import Decimal, InvalidOperation
import joblib
import pandas as pd
from django.conf import settings
from django.http import FileResponse, JsonResponse
from django.urls import path
from django.core.wsgi import get_wsgi_application
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import landscape, A4

ROOT = Path(__file__).resolve().parent
settings.configure(DEBUG=False, SECRET_KEY=secrets.token_hex(32), ROOT_URLCONF=__name__,
                   ALLOWED_HOSTS=os.getenv('APP_HOSTS','localhost,127.0.0.1,[::1],.onrender.com').split(','),
                   INSTALLED_APPS=[], MIDDLEWARE=['django.middleware.security.SecurityMiddleware'])
model = joblib.load(ROOT/'model.joblib')
fields = json.loads((ROOT/'fields.json').read_text())
names = [f[0] for f in fields]
labels = ['No disease recorded','Disease recorded']

def evaluate(rows):
    results, good, indices = [], [], []
    for i,row in enumerate(rows):
        errors, record, warnings = {}, {}, {}
        for name,title,lo,hi,step,choices,observed in fields:
            raw = str(row.get(name,'')).strip()
            try:
                x = Decimal(raw)
                if not x.is_finite() or not lo <= x <= hi or x % Decimal(str(step)):
                    raise ValueError
                if choices and str(int(x)) not in choices:
                    raise ValueError
                record[name] = float(x)
                if not observed[0] <= x <= observed[1]:
                    warnings[name] = f'Outside Cleveland range {observed[0]} to {observed[1]}'
            except (ValueError,InvalidOperation):
                errors[name] = 'Choose '+', '.join(choices) if choices else f'Expected {lo} to {hi}, step {step}'
        if None in row:
            errors['CSV'] = 'Too many columns'
        results.append(dict(values=[str(row.get(n) or '')[:32] if row.get(n)!=0 else '0' for n in names],errors=errors,warnings=warnings))
        if not errors:
            record['max_hr_pct']=record['thalach']/(220-record['age'])
            indices.append(i)
            good.append(record)
    if good:
        X=pd.DataFrame(good)[list(model.feature_names_in_)]
        for i,p in zip(indices,model.predict_proba(X)[:,1]):
            results[i].update(prediction=labels[int(p>0.5)],score=round(float(p),5))
    return results

def report(results):
    buf=io.BytesIO()
    c=Canvas(buf,pagesize=landscape(A4))
    c.setTitle('Team 68 | Prediction report')
    def header(title,heads,xs):
        c.setFillColorRGB(.12,.16,.17)
        c.setFont('Helvetica-Bold',15)
        c.drawString(24,555,'TEAM 68   /   '+title)
        c.setFont('Helvetica',9)
        c.drawString(24,535,'Cleveland Heart Disease  |  Logistic Regression  |  Educational use only  |  ! invalid input   * outside Cleveland range')
        c.setFont('Helvetica-Bold',8)
        for x,h in zip(xs,heads): c.drawString(x,510,h)
        return 490
    xs=[24]+[55+47*i for i in range(13)]+[666]
    y=0
    errors=[]
    for i,r in enumerate(results,1):
        if y<36:
            if i>1:c.showPage()
            y=header('PREDICTIONS',['Row',*names,'Prediction'],xs)
        c.setFont('Helvetica',8)
        for j,(x,v) in enumerate(zip(xs,[str(i),*r['values'],r.get('prediction','Invalid row')])):
            c.setFillColorRGB(.1,.15,.16)
            c.drawString(x,y,(v[:7] or '-') if 1<=j<=13 else v)
            if 1<=j<=13 and names[j-1] in r['errors']:
                c.setFillColorRGB(.85,0,0)
                c.drawString(x+36,y,'!')
            elif 1<=j<=13 and names[j-1] in r['warnings']:
                c.setFillColorRGB(.73,.45,0)
                c.drawString(x+36,y,'*')
        errors.extend((str(i),k,v) for k,v in r['warnings'].items())
        errors.extend((str(i),k,v) for k,v in r['errors'].items())
        y-=15
    for j,row in enumerate(errors):
        if j==0 or y<36:
            if y<90 or j:c.showPage();y=550
            else:y-=15
            c.setFont('Helvetica-Bold',10)
            c.drawString(24,y,'INPUT CHECKS      /      Row                  Feature                       Reason')
            y-=18
        c.setFont('Helvetica',9)
        for x,v in zip([135,210,310],row): c.drawString(x,y,v)
        y-=14
    c.save()
    buf.seek(0)
    return FileResponse(buf,as_attachment=True,filename='Team68_predictions.pdf')

def predict(request):
    if request.method!='POST':return JsonResponse({'error':'POST required'},status=405)
    try:
        if request.content_type=='text/csv':
            reader=csv.DictReader(io.StringIO(request.body.decode('utf-8-sig')),strict=True)
            if sorted(reader.fieldnames or [])!=sorted(names):
                raise ValueError('Use the 13 headers in the CSV template.')
            rows=[]
            for row in reader:
                if len(rows)>=500:raise ValueError('Maximum 500 records.')
                rows.append(row)
        else:
            rows=[json.loads(request.body)]
        if not rows or not all(isinstance(r,dict) for r in rows):raise ValueError('No records found.')
        result=evaluate(rows)
        if 'pdf' in request.GET:return report(result)
        return JsonResponse({'rows':result})
    except (ValueError,csv.Error,UnicodeError) as e:
        return JsonResponse({'error':str(e)[:150]},status=400)

def asset(request,file='index.html'):
    return FileResponse(open(ROOT/'public'/file,'rb'))

urlpatterns=[path('',asset),path('predict',predict)]+[path(f,asset,{'file':f}) for f in ['app.js','style.css','sample.csv','atom.svg']]
application=get_wsgi_application()
if __name__=='__main__':
    from django.core.management import execute_from_command_line
    execute_from_command_line(['app.py','runserver','127.0.0.1:8056','--noreload'])
