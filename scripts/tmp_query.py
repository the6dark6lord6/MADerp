import sqlite3
conn=sqlite3.connect('.data/mad_crm.db')
rows=list(conn.execute("SELECT id, client_company FROM incident WHERE id LIKE '%VIDTEP'"))
print(rows)
conn.close()
