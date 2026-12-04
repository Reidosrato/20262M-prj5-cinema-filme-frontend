
pipeline {
    agent any

    tools {
        nodejs 'NodeJS-22'
    }

    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        timestamps()
    }

    environment {
        APP_NAME = 'cinema-filme-frontend'
        APP_PORT = '7510'
        CONTAINER_PORT = '3001'
        GIT_URL = 'https://github.com/Reidosrato/20262M-prj5-cinema-filme-frontend.git'
        CINEMA_API_URL = 'http://host.docker.internal:7511/cinema/gateway'
    }

    stages {

        stage('Checkout GitHub') {
            steps {
                checkout([
                    $class: 'GitSCM',
                    branches: [[name: '*/main']],
                    userRemoteConfigs: [[url: "${GIT_URL}"]]
                ])
            }
        }

        stage('Instalar Dependências') {
            steps {
                sh 'node -v'
                sh 'npm -v'
                sh 'npm ci'
            }
        }

        stage('Validar Código') {
            steps {
                sh 'npm run lint'
                sh 'npm run typecheck'
            }
        }

        stage('Compilar Projeto Next') {
            steps {
                sh 'cat next.config.ts'
                sh 'rm -rf .next'
                sh 'npm run build'
            }
        }

        stage('Construir Imagem Docker') {
            steps {
                sh '''
                    set -eu
                    docker build -t "$APP_NAME:$BUILD_ID" .
                '''
            }
        }

        stage('Fazer Deploy') {
            steps {
                sh '''
                    set -eu
                    docker rm -f "$APP_NAME" || true
                    docker run -d \
                        --name "$APP_NAME" \
                        --restart unless-stopped \
                        --add-host=host.docker.internal:host-gateway \
                        -p "$APP_PORT:$CONTAINER_PORT" \
                        -e "CINEMA_API_URL=$CINEMA_API_URL" \
                        "$APP_NAME:$BUILD_ID"
                '''
            }
        }

        stage('Verificar Deploy') {
            steps {
                sh '''
                    set -eu
                    sleep 10

                    RUNNING=$(docker inspect \
                        --format '{{.State.Running}}' \
                        "$APP_NAME")

                    if [ "$RUNNING" != "true" ]; then
                        echo "ERRO: Frontend não está em execução."
                        docker logs --tail=50 "$APP_NAME" || true
                        exit 1
                    fi

                    docker exec "$APP_NAME" node -e '
                        fetch("http://127.0.0.1:3001")
                          .then((response) => {
                            console.log(`Frontend HTTP ${response.status}`);
                            if (!response.ok) process.exit(1);
                          })
                          .catch((error) => {
                            console.error(error);
                            process.exit(1);
                          });
                    '

                    docker exec "$APP_NAME" node -e '
                        const baseUrl = process.env.CINEMA_API_URL.endsWith("/")
                          ? process.env.CINEMA_API_URL
                          : process.env.CINEMA_API_URL + "/";
                        Promise.all(["filmes", "sessoes"].map((path) =>
                          fetch(new URL(path, baseUrl), {
                            signal: AbortSignal.timeout(10000),
                          })
                        ))
                          .then((responses) => {
                            responses.forEach((response, index) => {
                              console.log(
                                `API ${index === 0 ? "filmes" : "sessoes"} HTTP ${response.status}`
                              );
                              if (!response.ok) process.exitCode = 1;
                            });
                          })
                          .catch((error) => {
                            console.error("ERRO: API do Cinema inacessível.", error);
                            process.exit(1);
                          });
                    '

                    docker ps --filter "name=$APP_NAME"
                '''
            }
        }
    }

    post {
        success {
            echo 'Deploy do frontend Cinema realizado com sucesso na porta 7510.'
        }
        failure {
            echo 'Falha no pipeline do frontend Cinema.'
        }
    }
}
