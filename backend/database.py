import mysql.connector

def get_db_connection():
    
    connection = mysql.connector.connect(
        host="localhost",
        user="root",
        password="Durgesh@9604",
        database="resume"
    )
    return connection

#test database connection
if __name__ == "__main__":
    connection = get_db_connection()
    print("MySQL connected successfully")
    connection.close()