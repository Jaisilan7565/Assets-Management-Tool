pipeline {
    agent any

    stages {
        stage('Environment Check') {
            steps {
                echo 'Checking Docker and Compose versions...'
                sh 'docker --version'
                sh 'docker compose version || docker-compose version'
            }
        }

        stage('Build Containers') {
            steps {
                echo 'Building Docker images...'
                // Using docker compose (v2) with fallback to docker-compose (v1)
                sh 'docker compose build --no-cache || docker-compose build --no-cache'
            }
        }

        stage('Deploy') {
            steps {
                echo 'Stopping existing containers (if any)...'
                sh 'docker compose down || docker-compose down'
                
                echo 'Starting new containers in detached mode...'
                sh 'docker compose up -d || docker-compose up -d'
            }
        }

        stage('Verify Health') {
            steps {
                echo 'Waiting 15 seconds for containers to initialize and DB to sync...'
                sleep 15
                
                echo 'Verifying Frontend Nginx Proxy (Port 6080)...'
                sh 'curl -s -I http://localhost:6080 | grep "HTTP/1.1 200" || curl -s -I http://localhost:6080 | grep "HTTP/1.1 304"'
                
                echo 'Verifying Backend Health Check (Port 5004)...'
                sh 'curl -s -f http://localhost:5004/health'
            }
        }
    }

    post {
        always {
            echo 'Cleaning up dangling images to save disk space...'
            sh 'docker image prune -f'
        }
        success {
            echo 'Asset Management application deployed successfully on Port 6080!'
        }
        failure {
            echo 'Deployment failed. Printing container status and logs for diagnostics:'
            sh 'docker compose ps || docker-compose ps'
            sh 'docker compose logs --tail=50 || docker-compose logs --tail=50'
        }
    }
}
