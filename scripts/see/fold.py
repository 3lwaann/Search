import sys, glob, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from load import load
S=sys.argv[1]
w=load(glob.glob(S+'/x/efficientnet_lite0_pytorch_model/models/*.pth')[0])
def fold(conv,bn):
    k=w[conv+'.weight']; g=w[bn+'.weight']/np.sqrt(w[bn+'.running_var']+1e-3)
    return k*g[:,None,None,None], w[bn+'.bias']-w[bn+'.running_mean']*g
layers=[]  # name, kind, stride, relu, skipfrom
W={}
def add(name,conv,bn,kind,stride,relu):
    W[name]=fold(conv,bn); layers.append(dict(name=name,kind=kind,stride=stride,relu=relu))
add('stem','_conv_stem','_bn0','conv',2,True)
rows=[(1,3,1,1,32,16),(2,3,2,6,16,24),(2,5,2,6,24,40),(3,3,2,6,40,80),(3,5,1,6,80,112),(4,5,2,6,112,192),(1,3,1,6,192,320)]
b=0
for r,k,s,e,i,o in rows:
    for n in range(r):
        st=s if n==0 else 1; inp=i if n==0 else o; p=f'_blocks.{b}.'
        layers.append(dict(name=f'b{b}',kind='start',skip=st==1 and inp==o))
        if e!=1: add(f'b{b}e',p+'_expand_conv',p+'_bn0','conv',1,True)
        add(f'b{b}d',p+'_depthwise_conv',p+'_bn1','depth',st,True)
        add(f'b{b}p',p+'_project_conv',p+'_bn2','conv',1,False)
        layers.append(dict(name=f'b{b}',kind='end',skip=st==1 and inp==o)); b+=1
add('head','_conv_head','_bn1','conv',1,True)
fc=(w['_fc.weight'],w['_fc.bias'])
def onnx_model(W,path):
    from onnx import helper as h, numpy_helper as nh, TensorProto as T, save
    init=[nh.from_array(np.float32(0),'lo'),nh.from_array(np.float32(6),'hi'),nh.from_array(fc[0].astype('f4'),'fcw'),nh.from_array(fc[1].astype('f4'),'fcb')]
    nodes=[]; x='x'; keep=None
    for l in layers:
        n=l['name']
        if l['kind']=='start': keep=x; continue
        if l['kind']=='end':
            if l['skip']: nodes.append(h.make_node('Add',[x,keep],[n+'s'])); x=n+'s'
            continue
        k,bias=W[n]; init+= [nh.from_array(k.astype('f4'),n+'k'),nh.from_array(bias.astype('f4'),n+'b')]
        nodes.append(h.make_node('Conv',[x,n+'k',n+'b'],[n+'o'],auto_pad='SAME_UPPER',strides=[l['stride']]*2,group=k.shape[0] if l['kind']=='depth' else 1)); x=n+'o'
        if l['relu']: nodes.append(h.make_node('Clip',[x,'lo','hi'],[n+'r'])); x=n+'r'
    nodes+=[h.make_node('GlobalAveragePool',[x],['gap']),h.make_node('Flatten',['gap'],['feat']),h.make_node('Gemm',['feat','fcw','fcb'],['logits'],transB=1)]
    g=h.make_graph(nodes,'see',[h.make_tensor_value_info('x',T.FLOAT,['n',3,224,224])],[h.make_tensor_value_info('feat',T.FLOAT,['n',1280]),h.make_tensor_value_info('logits',T.FLOAT,['n',1000])],init)
    save(h.make_model(g,opset_imports=[h.make_opsetid('',13)],ir_version=8),path)
if __name__=='__main__':
    onnx_model(W,S+'/lite0.onnx'); print(len(layers), sum(a.size+b.size for a,b in W.values())/1e6,'M features')
