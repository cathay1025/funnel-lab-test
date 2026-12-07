import React from 'react';
import {createRoot} from 'react-dom/client';
import Studio from './app/studio';
import './app/globals.css';
import './demo.css';
function App(){return <><aside className="demo-banner" aria-label="公開測試版說明">公開測試版 · 免登入 · 資料只存在此瀏覽器，不會傳給其他人。請用「匯出」備份。<a href="./testing.html" target="_blank" rel="noreferrer">測試範圍與回報</a></aside><Studio userName="測試者" isLocal membership={{readOnly:false,isAdmin:false,plan:{id:'demo',name:'公開測試版',projectLimit:100,scenarioLimit:12,templateLimit:50,revision:0}}}/></>}
createRoot(document.getElementById('root')!).render(<App/>);
