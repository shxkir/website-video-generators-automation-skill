# everything the world needs, in one binary: json header, then aligned arrays
import os
OUT=os.environ.get('WORLD_OUT','out').rstrip('/')+'/'
import numpy as np,shutil
D=OUT; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/world/assets/')
import kitfile
from kitfile import geo,put
head={'mesh':{},'people':{}}
for n in ['panelA','panelB','floor','stuff','rails','gate','kiosk','barrier','cone','mast','jib']:
    if not os.path.exists(D+'k_%s.npz'%n): print('missing',n); continue
    z=np.load(D+'k_%s.npz'%n); head['mesh'][n]=geo(z['V'],z['N'],z['U'],z['T'],z['C'] if n in('gate','kiosk','barrier','cone','mast','jib') else None)
for w in('m1','m2','f1'):
    z=np.load(D+w+'_lod.npz'); A=z['anim'][:64]; P={'bones':A.shape[1],'frames':32,'cycle':float(z['speed']),'lod':[geo(z['V%d'%k],z['N%d'%k],z['U%d'%k],z['T%d'%k],None,z['I%d'%k],z['W%d'%k]) for k in range(3)]}
    R=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)          # blender -> three, applied both sides
    M=np.zeros_like(A); M[...,:3]=np.einsum('ij,fbjk,lk->fbil',R,A[...,:3],R); M[...,3]=np.einsum('ij,fbj->fbi',R,A[...,3])
    P['anim']=put(M.astype(np.float16)); head['people'][w]=P
kitfile.write(O+'kit.bin',head)
for f in ['panelA_c','panelA_n','panelB_c','panelB_n','floor_l','m1_c','m1_m','m1_n','m2_c','m2_m','m2_n','f1_c','f1_m','f1_n']:
    if os.path.exists(D+f+'.webp'): shutil.copy(D+f+'.webp',O+f+'.webp')
