# version=$(date "+%H-%M-%S_%d-%m-%y")
# echo $version

# Build Image
sudo docker build -t qa-ui:latest .

# Tag agar sesuai dengan registry lokal
sudo docker tag qa-ui:latest kodetr/siteai:latest

# Login jika belum
sudo docker login

# Push ke registry lokal
sudo docker push kodetr/siteai:latest

sudo docker run -d -p 3030:3030 --name siteai-container kodetr/siteai:latest