module.exports=async function fillBackupPassword(page,password){
 const field=page.locator('#backupPasswordField');
 await field.fill(password);
 if(await field.getAttribute('type')!=='password')throw Error('Senha visível');
 await page.locator('#backupPasswordForm [type=submit]').click();
};
